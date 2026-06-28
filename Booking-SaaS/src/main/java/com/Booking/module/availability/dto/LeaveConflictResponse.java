package com.Booking.module.availability.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Response DTO for leave conflict checking.
 * When creating a leave, this lists all affected appointments
 * that overlap with the leave date range.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Leave conflict check response")
public class LeaveConflictResponse {

    @Schema(description = "Whether there are conflicting appointments", example = "false")
    private boolean hasConflicts;

    @Schema(description = "Number of affected appointments", example = "0")
    private int conflictCount;

    @Schema(description = "List of conflicting appointments (empty if no conflicts)")
    private List<ConflictingAppointment> conflictingAppointments;

    @Schema(description = "Warning message for the frontend")
    private String message;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "A conflicting appointment details")
    public static class ConflictingAppointment {

        @Schema(description = "Appointment ID")
        private String appointmentId;

        @Schema(description = "Patient name")
        private String patientName;

        @Schema(description = "Appointment date")
        private LocalDate date;

        @Schema(description = "Appointment start time")
        private LocalTime startTime;

        @Schema(description = "Appointment end time")
        private LocalTime endTime;

        @Schema(description = "Appointment status")
        private String status;
    }
}
