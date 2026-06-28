package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.module.notification.entity.Notification;
import com.Booking.module.notification.repository.NotificationRepository;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import com.Booking.module.whatsapp.provider.WhatsAppProvider;
import com.Booking.module.whatsapp.provider.WhatsAppSendResult;
import com.Booking.module.whatsapp.repository.WhatsAppNotificationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * The queue worker: takes a persisted {@link WhatsAppNotificationLog} and drives
 * it through quota check → provider send → status update, with exponential
 * backoff retries (WhatsApp spec §4.4). Runs off the {@code whatsappExecutor}
 * pool so callers (appointment lifecycle, crons) never block on the provider.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsAppDispatchService {

    private static final int MAX_ATTEMPTS = 3;
    /** Backoff per attempt index (minutes): 1m, 5m, 30m — WhatsApp spec §4.4. */
    private static final int[] BACKOFF_MINUTES = {1, 5, 30};

    private final WhatsAppNotificationLogRepository logRepository;
    private final WhatsAppProvider provider;
    private final WhatsAppQuotaService quotaService;
    private final NotificationRepository notificationRepository;

    /** Async entry point used right after a log row is enqueued. */
    @Async("whatsappExecutor")
    public void dispatchAsync(String logId) {
        logRepository.findById(logId).ifPresent(this::dispatch);
    }

    /** Synchronous send of one log row. Safe to call from the retry sweep. */
    public void dispatch(WhatsAppNotificationLog logEntry) {
        // Quota check (time-sensitive — done at send, not enqueue).
        if (!quotaService.hasQuota(logEntry.getClinicId())) {
            hold(logEntry, "Monthly WhatsApp quota exhausted");
            return;
        }

        logEntry.setAttemptCount(logEntry.getAttemptCount() + 1);
        logEntry.setLastAttemptAt(LocalDateTime.now());

        WhatsAppSendResult result;
        try {
            result = provider.sendTemplate(
                    logEntry.getRecipientPhone(),
                    logEntry.getProviderTemplateId(),
                    logEntry.getVariables());
        } catch (Exception e) {
            log.warn("WhatsApp send threw for log={}: {}", logEntry.getId(), e.getMessage());
            result = WhatsAppSendResult.transientFailure(e.getMessage());
        }

        if (result.isSuccess()) {
            logEntry.setStatus(WhatsAppDeliveryStatus.SENT);
            logEntry.setProviderMessageId(result.getProviderMessageId());
            logEntry.setSentAt(LocalDateTime.now());
            logEntry.setNextRetryAt(null);
            logEntry.setFailureReason(null);
            quotaService.recordSend(logEntry.getClinicId());
            logRepository.save(logEntry);
            log.info("WhatsApp sent: log={} type={} msgId={}",
                    logEntry.getId(), logEntry.getType(), result.getProviderMessageId());
            return;
        }

        // Failure handling.
        logEntry.setFailureReason(result.getErrorMessage());
        if (result.isPermanent()) {
            logEntry.setStatus(WhatsAppDeliveryStatus.SKIPPED);
            logEntry.setNextRetryAt(null);
            logRepository.save(logEntry);
            log.warn("WhatsApp permanently failed: log={} reason={}",
                    logEntry.getId(), result.getErrorMessage());
            return;
        }

        if (logEntry.getAttemptCount() >= MAX_ATTEMPTS) {
            logEntry.setStatus(WhatsAppDeliveryStatus.FAILED);
            logEntry.setNextRetryAt(null);
            logRepository.save(logEntry);
            notifyAdmin(logEntry, "WhatsApp message failed after " + MAX_ATTEMPTS + " attempts");
        } else {
            int backoff = BACKOFF_MINUTES[Math.min(logEntry.getAttemptCount() - 1, BACKOFF_MINUTES.length - 1)];
            logEntry.setStatus(WhatsAppDeliveryStatus.FAILED);
            logEntry.setNextRetryAt(LocalDateTime.now().plusMinutes(backoff));
            logRepository.save(logEntry);
            log.info("WhatsApp send failed, retry in {}m: log={} attempt={}",
                    backoff, logEntry.getId(), logEntry.getAttemptCount());
        }
    }

    private void hold(WhatsAppNotificationLog logEntry, String reason) {
        logEntry.setStatus(WhatsAppDeliveryStatus.HELD);
        logEntry.setFailureReason(reason);
        logRepository.save(logEntry);
        notifyAdmin(logEntry, reason);
        log.warn("WhatsApp message held: log={} reason={}", logEntry.getId(), reason);
    }

    /** Surfaces held/failed sends to clinic staff via the in-app notification bell. */
    private void notifyAdmin(WhatsAppNotificationLog logEntry, String message) {
        notificationRepository.save(Notification.builder()
                .clinicId(logEntry.getClinicId())
                .title("WhatsApp notification issue")
                .message(message + " (" + logEntry.getType() + ")")
                .read(false)
                .build());
    }
}
