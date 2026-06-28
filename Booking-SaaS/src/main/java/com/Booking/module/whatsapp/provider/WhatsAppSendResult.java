package com.Booking.module.whatsapp.provider;

import lombok.Builder;
import lombok.Data;

/**
 * Outcome of a single provider send call.
 *
 * <p>{@code success=false} with {@code permanent=true} signals a non-retryable
 * failure (e.g. invalid number) — the worker marks the log SKIPPED rather than
 * scheduling a retry (WhatsApp spec §4.4).
 */
@Data
@Builder
public class WhatsAppSendResult {

    private boolean success;

    /** Provider-assigned message id, used to correlate delivery webhooks. */
    private String providerMessageId;

    private String errorMessage;

    /** True for failures that should NOT be retried. */
    @Builder.Default
    private boolean permanent = false;

    public static WhatsAppSendResult ok(String providerMessageId) {
        return WhatsAppSendResult.builder().success(true).providerMessageId(providerMessageId).build();
    }

    public static WhatsAppSendResult transientFailure(String error) {
        return WhatsAppSendResult.builder().success(false).permanent(false).errorMessage(error).build();
    }

    public static WhatsAppSendResult permanentFailure(String error) {
        return WhatsAppSendResult.builder().success(false).permanent(true).errorMessage(error).build();
    }
}
