package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/** Request to add a clinic holiday. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Clinic holiday request")
public class HolidayRequest {

    @Schema(description = "Holiday date", example = "2026-12-25")
    @NotNull(message = "Holiday date is required")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate holidayDate;

    @Schema(description = "Holiday name", example = "Christmas")
    @NotBlank(message = "Holiday name is required")
    private String holidayName;
}
