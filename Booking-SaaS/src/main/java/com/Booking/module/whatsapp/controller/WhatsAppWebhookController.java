package com.Booking.module.whatsapp.controller;

import com.Booking.module.whatsapp.service.WebhookVerificationService;
import com.Booking.module.whatsapp.service.WhatsAppInboundService;
import com.Booking.module.whatsapp.service.WhatsAppWebhookService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Receives WhatsApp provider callbacks (delivery status + inbound messages).
 *
 * All endpoints verify the HMAC-SHA256 signature from the provider before
 * processing the payload — preventing forged webhook injection attacks.
 */
@Slf4j
@RestController
@RequestMapping("/webhooks/whatsapp")
@RequiredArgsConstructor
@Tag(name = "WhatsApp Webhooks", description = "Provider delivery-status + inbound callbacks")
public class WhatsAppWebhookController {

    private final WhatsAppWebhookService webhookService;
    private final WhatsAppInboundService inboundService;
    private final WebhookVerificationService verificationService;
    private final ObjectMapper objectMapper;

    @PostMapping("/status")
    @Operation(summary = "Flat delivery-status callback (Twilio-style)")
    public ResponseEntity<Void> status(
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            @RequestBody byte[] rawBody) {

        if (!verificationService.isValid(rawBody, signature)) {
            log.warn("SECURITY: Webhook /status rejected — signature invalid");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            Map<?, ?> payload = objectMapper.readValue(rawBody, Map.class);
            String messageId = firstNonNull(payload, "MessageSid", "messageId", "message_id", "id");
            String status    = firstNonNull(payload, "MessageStatus", "status", "event");
            String error     = firstNonNull(payload, "ErrorMessage", "error", "failureReason");
            webhookService.applyStatusUpdate(messageId, status, error);
        } catch (Exception e) {
            log.warn("Failed to process WhatsApp /status webhook: {}", e.getMessage());
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/inbound")
    @Operation(summary = "Inbound messages + delivery statuses (LeminAi webhook URL)")
    public ResponseEntity<Void> inbound(
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            @RequestBody byte[] rawBody) {

        if (!verificationService.isValid(rawBody, signature)) {
            log.warn("SECURITY: Webhook /inbound rejected — signature invalid");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            JsonNode payload = objectMapper.readTree(rawBody);
            handleEnvelope(payload);
        } catch (Exception e) {
            log.warn("Failed to process WhatsApp inbound webhook: {}", e.getMessage(), e);
        }
        // Always 200 quickly so the provider does not retry on our processing time
        return ResponseEntity.ok().build();
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private void handleEnvelope(JsonNode payload) {
        if (payload == null || payload.isNull()) return;

        // Meta envelope: entry[].changes[].value.{statuses,messages}
        JsonNode entries = payload.path("entry");
        if (entries.isArray()) {
            for (JsonNode entry : entries) {
                for (JsonNode change : entry.path("changes")) {
                    JsonNode value = change.path("value");
                    processStatuses(value.path("statuses"));
                    processMessages(value.path("messages"));
                }
            }
        }

        // Flatter shapes some panels send directly
        processStatuses(payload.path("statuses"));
        processMessages(payload.path("messages"));

        // Single flat status object
        if (payload.hasNonNull("status") && (payload.hasNonNull("id") || payload.hasNonNull("message_id"))) {
            String id     = text(payload, "id", "message_id", "wamid");
            String status = payload.get("status").asText();
            String error  = text(payload, "error", "errors");
            webhookService.applyStatusUpdate(id, status, error);
        }
    }

    private void processStatuses(JsonNode statuses) {
        if (!statuses.isArray()) return;
        for (JsonNode s : statuses) {
            String id     = text(s, "id", "message_id", "wamid");
            String status = text(s, "status", "message_status");
            String error  = s.path("errors").isArray() && !s.path("errors").isEmpty()
                    ? s.path("errors").get(0).path("title").asText(null)
                    : text(s, "error");
            if (id != null && status != null) {
                webhookService.applyStatusUpdate(id, status, error);
            }
        }
    }

    private void processMessages(JsonNode messages) {
        if (!messages.isArray()) return;
        for (JsonNode m : messages) {
            String from = text(m, "from", "sender", "wa_id");
            String type = text(m, "type");
            String body = m.path("text").path("body").asText(null);
            log.info("Inbound WhatsApp message from={} type={}", from, type);
            inboundService.handleInbound(from, body);
        }
    }

    private String text(JsonNode node, String... keys) {
        for (String key : keys) {
            JsonNode v = node.get(key);
            if (v != null && !v.isNull() && !v.asText().isBlank()) return v.asText();
        }
        return null;
    }

    private String firstNonNull(Map<?, ?> payload, String... keys) {
        for (String key : keys) {
            Object value = payload.get(key);
            if (value != null) return value.toString();
        }
        return null;
    }
}
