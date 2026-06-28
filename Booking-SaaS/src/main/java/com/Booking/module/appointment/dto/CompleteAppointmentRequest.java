package com.Booking.module.appointment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for completing an appointment.
 * The doctor fills in the diagnosis, treatment provided, and optional follow-up schedule.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Complete-appointment request — diagnosis, treatment, and follow-up")
public class CompleteAppointmentRequest {

    @Size(max = 2000, message = "Diagnosis must not exceed 2000 characters")
    @Schema(description = "Doctor's diagnosis / findings", example = "Acute pulpitis on tooth #36 requiring root canal treatment")
    private String diagnosis;

    @Size(max = 2000, message = "Treatment description must not exceed 2000 characters")
    @Schema(description = "Treatment provided during the appointment", example = "Root canal treatment initiated — cleaning and shaping completed, temporary filling placed")
    private String treatment;

    @Min(value = 1, message = "Follow-up days must be at least 1")
    @Max(value = 365, message = "Follow-up days must not exceed 365")
    @Schema(description = "Follow-up after N days (e.g. 3, 7, 10, 15, 30)", example = "7")
    private Integer followUpDays;
}
