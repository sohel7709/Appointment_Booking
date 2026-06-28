package com.Booking.module.whatsapp.provider;

import java.util.List;
import java.util.Optional;

/**
 * Abstraction over the WhatsApp Business API provider (WhatsApp spec §4.1).
 *
 * <p>Implementations: a no-credentials {@link LoggingWhatsAppProvider} for dev,
 * and {@link LeminaiWhatsAppProvider} for production. Swapping providers must not
 * touch the trigger engine or dispatch worker.
 */
public interface WhatsAppProvider {

    /**
     * Sends a pre-approved template message.
     *
     * @param toPhone            recipient phone in E.164 form (digits, country code, no '+')
     * @param providerTemplateId the Meta-approved template name
     * @param variables          ordered body placeholder values ({{1}}, {{2}}, ...)
     */
    WhatsAppSendResult sendTemplate(String toPhone, String providerTemplateId, List<String> variables);

    /**
     * Fetches the current delivery status of a previously sent message.
     *
     * <p>Used by providers that expose status via polling rather than webhooks
     * (e.g. LeminAi's {@code GET /api/v1/messages/{id}}). Returns the raw provider
     * status token (sent/delivered/read/failed), or empty when polling is
     * unsupported or the lookup fails.
     */
    default Optional<String> fetchStatus(String providerMessageId) {
        return Optional.empty();
    }
}
