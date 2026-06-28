package com.Booking.module.whatsapp.provider;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Default dev/MVP provider: logs the send and returns a synthetic message id
 * instead of calling a real WhatsApp Business API. Active until a real provider
 * adapter (Twilio/Gupshup) bean is registered and marked {@code @Primary}.
 *
 * <p>Lets the full queue → send → log → webhook pipeline be exercised end-to-end
 * before provider credentials and Meta template approval are in place
 * (WhatsApp spec §4.1, §9 Sprint 1).
 */
@Slf4j
@Component
public class LoggingWhatsAppProvider implements WhatsAppProvider {

    @Override
    public WhatsAppSendResult sendTemplate(String toPhone, String providerTemplateId, List<String> variables) {
        if (toPhone == null || toPhone.isBlank()) {
            return WhatsAppSendResult.permanentFailure("Missing recipient phone");
        }
        String fakeId = "dev-" + UUID.randomUUID();
        log.info("[WhatsApp:DEV] to={} template={} vars={} -> messageId={}",
                toPhone, providerTemplateId, variables, fakeId);
        return WhatsAppSendResult.ok(fakeId);
    }
}
