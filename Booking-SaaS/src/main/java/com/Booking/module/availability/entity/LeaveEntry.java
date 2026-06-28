package com.Booking.module.availability.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * Embedded document — represents a single leave period for a doctor.
 * A doctor is unavailable on every date within [{@code startDate}, {@code endDate}].
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveEntry {

    /** Unique identifier for this leave — used to target removal. */
    private String leaveId;

    /** First day of leave (inclusive). */
    private LocalDate startDate;

    /** Last day of leave (inclusive). */
    private LocalDate endDate;

    /** Optional human-readable reason (vacation, sick, conference …). */
    private String reason;
}
