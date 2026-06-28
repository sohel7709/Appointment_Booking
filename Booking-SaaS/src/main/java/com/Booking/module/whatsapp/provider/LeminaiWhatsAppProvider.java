package com.Booking.module.whatsapp.provider;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * WhatsApp provider backed by LeminAi (https://leminai.com, API host app.leminai.com).
 *
 * <p>Active only when {@code app.whatsapp.provider=leminai}; marked {@code @Primary}
 * so it wins over {@link LoggingWhatsAppProvider} when present.
 *
 * <p>Implements the documented LeminAi Wrapper API:
 * <ul>
 *   <li>Send template — {@code POST /api/v1/messages/template}, body in Meta Graph
 *       {@code components}/{@code parameters} format, returns the WAMID synchronously.</li>
 *   <li>Status — {@code GET /api/v1/messages/{id}} (polled; LeminAi has no webhook),
 *       returns sent/delivered/read/failed.</li>
 * </ul>
 * Auth on every call: {@code Authorization: Bearer <api-key>}.
 */
@Slf4j
@Component
@Primary
@ConditionalOnProperty(prefix = "app.whatsapp", name = "provider", havingValue = "leminai")
public class LeminaiWhatsAppProvider implements WhatsAppProvider {

    private final RestClient restClient;
    private final String apiKey;
    private final String templateLanguage;
    private final String defaultCountryCode;

    public LeminaiWhatsAppProvider(
            @Value("${app.whatsapp.leminai.base-url:https://app.leminai.com}") String baseUrl,
            @Value("${app.whatsapp.leminai.api-key:}") String apiKey,
            @Value("${app.whatsapp.leminai.template-language:en_US}") String templateLanguage,
            @Value("${app.whatsapp.leminai.default-country-code:91}") String defaultCountryCode) {
        this.apiKey = apiKey;
        this.templateLanguage = templateLanguage;
        this.defaultCountryCode = defaultCountryCode;
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
        log.info("LeminAi WhatsApp provider active (baseUrl={}, lang={})", baseUrl, templateLanguage);
    }

    /**
     * Normalises a stored mobile to LeminAi's required form: digits only, with
     * country code, no leading '+'. A bare 10-digit number gets the default
     * country code prepended.
     */
    private String normalizePhone(String raw) {
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 10) {
            digits = defaultCountryCode + digits;
        }
        return digits;
    }

    @Override
    public WhatsAppSendResult sendTemplate(String toPhone, String providerTemplateId, List<String> variables) {
        if (toPhone == null || toPhone.isBlank()) {
            return WhatsAppSendResult.permanentFailure("Missing recipient phone");
        }
        if (apiKey == null || apiKey.isBlank()) {
            return WhatsAppSendResult.transientFailure("LeminAi api-key not configured");
        }

        try {
            JsonNode response = restClient.post()
                    .uri("/api/v1/messages/template")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(buildTemplateBody(toPhone, providerTemplateId, variables))
                    .retrieve()
                    .body(JsonNode.class);
            return interpret(response);
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            // 4xx — bad number / bad template / outside policy: permanent, do not retry.
            log.warn("LeminAi 4xx for {}: {}", toPhone, e.getResponseBodyAsString());
            return WhatsAppSendResult.permanentFailure("LeminAi rejected message: " + e.getStatusText());
        } catch (Exception e) {
            // 5xx / network / timeout — transient, allow retry.
            log.warn("LeminAi send failed for {}: {}", toPhone, e.getMessage());
            return WhatsAppSendResult.transientFailure(e.getMessage());
        }
    }

    @Override
    public Optional<String> fetchStatus(String providerMessageId) {
        if (providerMessageId == null || providerMessageId.isBlank()
                || apiKey == null || apiKey.isBlank()) {
            return Optional.empty();
        }
        try {
            JsonNode response = restClient.get()
                    .uri("/api/v1/messages/{id}", providerMessageId)
                    .header("Authorization", "Bearer " + apiKey)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) {
                return Optional.empty();
            }
            String status = firstText(response, "status", "message_status");
            if (status == null) {
                status = firstText(response.path("data"), "status", "message_status");
            }
            return Optional.ofNullable(status);
        } catch (Exception e) {
            log.debug("LeminAi status poll failed for {}: {}", providerMessageId, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Builds the LeminAi send-template body in Meta Graph format. Only a body
     * component is emitted (header/media/buttons are not used by the current
     * appointment templates). Ordered {@code variables} map to {{1}}, {{2}}, ...
     */
    private Map<String, Object> buildTemplateBody(String toPhone, String templateName, List<String> variables) {
        Map<String, Object> body = new HashMap<>();
        body.put("to", normalizePhone(toPhone));
        body.put("template_name", templateName);
        body.put("language", templateLanguage);

        if (variables != null && !variables.isEmpty()) {
            List<Map<String, Object>> parameters = new ArrayList<>();
            for (String value : variables) {
                Map<String, Object> param = new HashMap<>();
                param.put("type", "text");
                param.put("text", value == null ? "" : value);
                parameters.add(param);
            }
            Map<String, Object> bodyComponent = new HashMap<>();
            bodyComponent.put("type", "body");
            bodyComponent.put("parameters", parameters);
            body.put("components", List.of(bodyComponent));
        }
        return body;
    }

    /** Extracts the WAMID/message_id from the send response. */
    private WhatsAppSendResult interpret(JsonNode response) {
        if (response == null) {
            return WhatsAppSendResult.transientFailure("Empty response from LeminAi");
        }
        if (response.hasNonNull("status")
                && response.get("status").asText().equalsIgnoreCase("error")) {
            return WhatsAppSendResult.transientFailure(
                    response.path("message").asText("LeminAi reported an error"));
        }
        String id = firstText(response, "message_id", "wamid", "id", "messageId");
        if (id == null) {
            id = firstText(response.path("data"), "message_id", "wamid", "id", "messageId");
        }
        if (id != null) {
            return WhatsAppSendResult.ok(id);
        }
        return WhatsAppSendResult.transientFailure("LeminAi response missing message id");
    }

    private String firstText(JsonNode node, String... keys) {
        if (node == null || node.isMissingNode()) {
            return null;
        }
        for (String key : keys) {
            JsonNode value = node.get(key);
            if (value != null && !value.isNull() && !value.asText().isBlank()) {
                return value.asText();
            }
        }
        return null;
    }
}
