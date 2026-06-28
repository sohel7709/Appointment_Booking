package com.Booking.common.enums;

/**
 * Types of appointment bookings supported by the system.
 *
 * <ul>
 *   <li>{@code ONLINE_BOOKING} — Patient booked via the public portal</li>
 *   <li>{@code WALK_IN} — Patient walked in without prior appointment</li>
 *   <li>{@code PHONE_BOOKING} — Staff created appointment over the phone</li>
 * </ul>
 */
public enum AppointmentType {
    ONLINE_BOOKING,
    WALK_IN,
    PHONE_BOOKING,
    EMERGENCY
}