package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import com.Booking.module.whatsapp.repository.WhatsAppNotificationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Applies provider delivery-status callbacks to the matching log row
 * (WhatsApp spec §4.5). Correlation is by {@code providerMessageId}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsAppWebhookService {

    private final WhatsAppNotificationLogRepository logRepository;

    /**
     * @param providerMessageId provider's message id
     * @param rawStatus         provider status token (sent/delivered/read/failed)
     * @param failureReason     optional error detail when failed
     */
    public void applyStatusUpdate(String providerMessageId, String rawStatus, String failureReason) {
        if (providerMessageId == null || rawStatus == null) {
            return;
        }
        WhatsAppNotificationLog logEntry = logRepository.findByProviderMessageId(providerMessageId).orElse(null);
        if (logEntry == null) {
            log.warn("WhatsApp webhook for unknown messageId={}", providerMessageId);
            return;
        }

        LocalDateTime now = LocalDateTime.now();
        switch (rawStatus.toLowerCase()) {
            case "sent" -> {
                logEntry.setStatus(WhatsAppDeliveryStatus.SENT);
                if (logEntry.getSentAt() == null) logEntry.setSentAt(now);
            }
            case "delivered" -> {
                logEntry.setStatus(WhatsAppDeliveryStatus.DELIVERED);
                logEntry.setDeliveredAt(now);
            }
            case "read" -> {
                logEntry.setStatus(WhatsAppDeliveryStatus.READ);
                logEntry.setReadAt(now);
            }
            case "failed", "undelivered" -> {
                logEntry.setStatus(WhatsAppDeliveryStatus.FAILED);
                logEntry.setFailureReason(failureReason != null ? failureReason : "Provider reported failure");
            }
            default -> log.debug("Ignoring unknown WhatsApp status '{}' for {}", rawStatus, providerMessageId);
        }
        logRepository.save(logEntry);
    }
}
