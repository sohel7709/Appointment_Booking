package com.Booking.module.availability.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

/**
 * Embedded document — represents a single working session within a day.
 * A day can have multiple sessions (e.g., 10:00-13:00 and 16:00-20:00).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Session {

    /** Start of the session (inclusive). */
    private LocalTime startTime;

    /** End of the session (exclusive). */
    private LocalTime endTime;
}
