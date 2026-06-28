package com.Booking.module.whatsapp.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Verifies HMAC-SHA256 signatures on incoming WhatsApp webhook payloads.
 *
 * LeminAI (Meta-based) sends the signature as:
 *   X-Hub-Signature-256: sha256=<hex>
 *
 * Verification is skipped (logged as warning) when WHATSAPP_WEBHOOK_SECRET
 * is not configured — this allows development without the secret while
 * making the missing-secret visible in logs.
 */
@Slf4j
@Service
public class WebhookVerificationService {

    private static final String HMAC_ALGO = "HmacSHA256";
    private static final String SIG_HEADER = "X-Hub-Signature-256";
    private static final String SIG_PREFIX = "sha256=";

    @Value("${app.whatsapp.webhook-secret:}")
    private String webhookSecret;

    /**
     * Returns true if the request payload matches the signature in the header,
     * or if no webhook secret is configured (dev mode — logs a warning).
     *
     * @param rawBody   the raw request body bytes (before JSON parsing)
     * @param signature the value of the X-Hub-Signature-256 header
     */
    public boolean isValid(byte[] rawBody, String signature) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            log.warn("SECURITY: Webhook received but WHATSAPP_WEBHOOK_SECRET is not set — "
                    + "signature verification skipped. Set the secret in production.");
            return true;
        }

        if (signature == null || !signature.startsWith(SIG_PREFIX)) {
            log.warn("SECURITY: Webhook rejected — missing or malformed {} header", SIG_HEADER);
            return false;
        }

        String expectedHex = signature.substring(SIG_PREFIX.length());
        String actualHex   = computeHmac(rawBody);

        if (actualHex == null) return false;

        // Constant-time comparison to prevent timing attacks
        boolean valid = MessageDigest.isEqual(
                expectedHex.getBytes(StandardCharsets.UTF_8),
                actualHex.getBytes(StandardCharsets.UTF_8)
        );

        if (!valid) {
            log.warn("SECURITY: Webhook signature mismatch — possible spoofed request");
        }
        return valid;
    }

    private String computeHmac(byte[] body) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGO);
            mac.init(new SecretKeySpec(
                    webhookSecret.getBytes(StandardCharsets.UTF_8), HMAC_ALGO));
            return HexFormat.of().formatHex(mac.doFinal(body));
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            log.error("SECURITY: Failed to compute webhook HMAC", e);
            return null;
        }
    }
}
