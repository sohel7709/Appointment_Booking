package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Response DTO for a holiday entry — matches the frontend contract.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Holiday entry response")
public class HolidayResponse {

    @Schema(description = "Holiday entry ID", example = "uuid")
    private String id;

    @Schema(description = "Doctor ID", example = "uuid")
    private String doctorId;

    @Schema(description = "Holiday date", example = "2026-12-25")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate date;

    @Schema(description = "Reason for the holiday", example = "Christmas")
    private String reason;

    @Schema(description = "Whether it's a full-day holiday", example = "true")
    private boolean isFullDay;

    @Schema(description = "Start time if partial holiday (HH:mm)", example = "null")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;

    @Schema(description = "End time if partial holiday (HH:mm)", example = "null")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;
}
