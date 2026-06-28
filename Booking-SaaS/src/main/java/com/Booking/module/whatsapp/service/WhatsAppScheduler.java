package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.whatsapp.entity.WhatsAppFollowUp;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import com.Booking.module.whatsapp.provider.WhatsAppProvider;
import com.Booking.module.whatsapp.repository.WhatsAppFollowUpRepository;
import com.Booking.module.whatsapp.repository.WhatsAppNotificationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Scheduled (cron) side of the trigger engine (WhatsApp spec §4.3B, §6.2/§6.5/§6.6)
 * plus the failed-message retry sweep (§4.4).
 *
 * <p>Replaces the spec's BullMQ delayed jobs with Spring {@code @Scheduled} —
 * appropriate since this project has no Redis. The {@code reminderSent*} flags
 * make the daily jobs idempotent across re-runs and multiple fire times.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WhatsAppScheduler {

    private final WhatsAppFollowUpRepository followUpRepository;
    private final AppointmentRepository appointmentRepository;
    private final WhatsAppNotificationLogRepository logRepository;
    private final WhatsAppNotificationService notificationService;
    private final WhatsAppDispatchService dispatchService;
    private final WhatsAppProvider provider;
    private final WhatsAppWebhookService webhookService;

    @Value("${app.whatsapp.status-poll-window-hours:48}")
    private int statusPollWindowHours;

    /** Follow-up reminders — runs at 09:00 and 18:00 daily (spec §4.3B). */
    @Scheduled(cron = "${app.whatsapp.followup-cron:0 0 9,18 * * *}")
    public void sendFollowUpReminders() {
        LocalDate today = LocalDate.now();
        LocalDate tomorrow = today.plusDays(1);

        List<WhatsAppFollowUp> t1 = followUpRepository.findByFollowUpDateAndReminderSentT1False(tomorrow);
        for (WhatsAppFollowUp f : t1) {
            notificationService.sendFollowUpT1(f);
            f.setReminderSentT1(true);
            followUpRepository.save(f);
        }

        List<WhatsAppFollowUp> dayOf = followUpRepository.findByFollowUpDateAndReminderSentTodayFalse(today);
        for (WhatsAppFollowUp f : dayOf) {
            notificationService.sendFollowUpToday(f);
            f.setReminderSentToday(true);
            followUpRepository.save(f);
        }
        log.info("Follow-up cron: {} T-1, {} day-of reminders enqueued", t1.size(), dayOf.size());
    }

    /** Pre-visit reminders for tomorrow's confirmed appointments — 18:00 daily (spec §6.2). */
    @Scheduled(cron = "${app.whatsapp.reminder-cron:0 0 18 * * *}")
    public void sendAppointmentReminders() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        List<Appointment> appts = appointmentRepository
                .findByAppointmentDateAndStatusAndDeletedFalse(tomorrow, AppointmentStatus.CONFIRMED);
        for (Appointment appt : appts) {
            notificationService.sendAppointmentReminder(appt);
        }
        log.info("Appointment reminder cron: {} reminders enqueued for {}", appts.size(), tomorrow);
    }

    /** Retry sweep for FAILED messages whose backoff window has elapsed — every 5 min (spec §4.4). */
    @Scheduled(fixedDelayString = "${app.whatsapp.retry-sweep-ms:300000}")
    public void retryFailed() {
        List<WhatsAppNotificationLog> due = logRepository
                .findByStatusAndNextRetryAtBefore(WhatsAppDeliveryStatus.FAILED, LocalDateTime.now());
        if (due.isEmpty()) {
            return;
        }
        log.info("Retry sweep: re-dispatching {} failed WhatsApp messages", due.size());
        for (WhatsAppNotificationLog logEntry : due) {
            dispatchService.dispatch(logEntry);
        }
    }

    /**
     * Delivery-status poll — LeminAi exposes status via GET, not webhooks.
     * Polls recently-sent messages that are not yet READ/FAILED and applies the
     * provider's reported status through the same path as a webhook update.
     */
    @Scheduled(fixedDelayString = "${app.whatsapp.status-poll-ms:120000}")
    public void pollDeliveryStatus() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(statusPollWindowHours);
        List<WhatsAppNotificationLog> pending = logRepository
                .findByStatusInAndProviderMessageIdIsNotNullAndCreatedAtAfter(
                        List.of(WhatsAppDeliveryStatus.SENT, WhatsAppDeliveryStatus.DELIVERED), cutoff);
        if (pending.isEmpty()) {
            return;
        }
        int updated = 0;
        for (WhatsAppNotificationLog logEntry : pending) {
            String status = provider.fetchStatus(logEntry.getProviderMessageId()).orElse(null);
            if (status != null) {
                webhookService.applyStatusUpdate(logEntry.getProviderMessageId(), status, null);
                updated++;
            }
        }
        log.debug("Status poll: checked {} messages, {} updated", pending.size(), updated);
    }
}
