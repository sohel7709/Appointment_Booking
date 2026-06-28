package com.Booking.module.appointment.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Request DTO for rescheduling an existing appointment.
 * Only new date/time slots are required.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Reschedule-appointment request")
public class RescheduleRequest {

    @Schema(description = "New appointment date (yyyy-MM-dd)", example = "2026-07-20")
    @NotNull(message = "New appointment date is required")
    @FutureOrPresent(message = "New appointment date must be today or in the future")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate newAppointmentDate;

    @Schema(description = "New start time (HH:mm)", example = "14:00")
    @NotNull(message = "New start time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime newStartTime;

    @Schema(description = "New end time (HH:mm)", example = "14:30")
    @NotNull(message = "New end time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime newEndTime;
}
