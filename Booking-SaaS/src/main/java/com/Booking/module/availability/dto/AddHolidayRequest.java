package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * Request to add a single holiday — matches the frontend contract.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Add holiday request")
public class AddHolidayRequest {

    @NotNull(message = "Holiday date is required")
    @Schema(description = "Holiday date", example = "2026-07-04")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate date;

    @Schema(description = "Reason for the holiday", example = "Holiday")
    private String reason;

    @Schema(description = "Whether it's a full-day holiday", example = "true")
    private boolean isFullDay;
}
