package com.Booking.common.enums;

/**
 * Lifecycle states for an Appointment.
 *
 * <pre>
 * PENDING → CONFIRMED → COMPLETED
 *         ↘ CANCELLED
 *         ↘ NO_SHOW
 * </pre>
 */
public enum AppointmentStatus {

    /** Appointment has been booked but not yet confirmed by staff. */
    PENDING,

    /** Appointment confirmed by clinic staff. */
    CONFIRMED,

    /** Appointment has been attended and the visit concluded. */
    COMPLETED,

    /** Appointment cancelled by staff or patient. */
    CANCELLED,

    /** Patient did not show up. */
    NO_SHOW
}
