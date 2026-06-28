package com.Booking.common.enums;

/**
 * The catalogue of WhatsApp message types the platform can send.
 *
 * <p>Each value maps to a Meta-approved {@code NotificationTemplate} and is
 * referenced by the trigger engine, the per-clinic settings, and delivery logs.
 * See the WhatsApp Notification System spec, §2 (feature list) and §6 (flows).
 */
public enum WhatsAppNotificationType {

    /** Feature #1 — fires when an appointment is CONFIRMED. */
    BOOKING_CONFIRMATION,

    /** Feature #2 — fires when an appointment is COMPLETED (Google review request). */
    REVIEW_REQUEST,

    /** Feature #3 — one day before a follow-up date. */
    FOLLOWUP_T1,

    /** Feature #4 — on the follow-up date, includes booking link. */
    FOLLOWUP_TODAY,

    /** Feature #5 — pre-visit reminder, day before a confirmed appointment. */
    APPOINTMENT_REMINDER,

    /** Feature #6 — fires when an appointment is CANCELLED. */
    CANCELLATION,

    /** Feature #7 — fires when an appointment date/time changes. */
    RESCHEDULE,

    /** Feature #8 — doctor marks leave on a date with existing bookings. */
    LEAVE_CONFLICT,

    /** Feature #9 — doctor saves a prescription; sends PDF download link to patient. */
    PRESCRIPTION_READY
}
