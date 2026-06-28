package com.Booking.common.enums;

/**
 * Lifecycle of a single WhatsApp message attempt.
 *
 * <pre>
 * QUEUED → SENT → DELIVERED → READ
 *        ↘ FAILED        (provider error / invalid number)
 *        ↘ HELD          (quota exhausted / patient not opted in / type disabled)
 *        ↘ SKIPPED       (permanently not sendable, no retry)
 * </pre>
 */
public enum WhatsAppDeliveryStatus {

    /** Persisted, awaiting the dispatch worker. */
    QUEUED,

    /** Handed to the provider API successfully. */
    SENT,

    /** Provider webhook reported delivery to the handset. */
    DELIVERED,

    /** Provider webhook reported the patient read the message. */
    READ,

    /** Send failed — eligible for retry until attempts are exhausted. */
    FAILED,

    /** Withheld for a business reason (quota / opt-in / disabled type); admin notified. */
    HELD,

    /** Permanently not sendable (e.g. missing phone, opted out); no retry. */
    SKIPPED
}
