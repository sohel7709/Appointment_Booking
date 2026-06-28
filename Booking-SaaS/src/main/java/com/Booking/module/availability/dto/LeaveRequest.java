package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/** Request to record a leave period for a doctor. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Leave application request")
public class LeaveRequest {

    @Schema(description = "First day of leave (inclusive)", example = "2026-07-01")
    @NotNull(message = "Leave start date is required")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

    @Schema(description = "Last day of leave (inclusive)", example = "2026-07-05")
    @NotNull(message = "Leave end date is required")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate endDate;

    @Schema(description = "Reason for leave", example = "Annual vacation")
    private String reason;
}
