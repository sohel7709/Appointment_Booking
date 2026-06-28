package com.Booking.module.availability.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.List;

/**
 * Embedded document — working-hour definition for one day of the week.
 *
 * <p>When {@code working = false} the doctor is not available on that day
 * regardless of sessions.
 *
 * <p>Supports multiple sessions per day (e.g., 10:00-13:00 and 16:00-20:00).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DaySchedule {

    /** Day of the week (ISO: MON=1 … SUN=7). */
    private DayOfWeek dayOfWeek;

    /** Whether the doctor works on this day. */
    @Builder.Default
    private boolean working = false;

    /**
     * One or more working sessions for this day.
     * Each session has a startTime and endTime.
     * When working=true, at least one session is expected.
     */
    @Builder.Default
    private List<Session> sessions = new ArrayList<>();
}
