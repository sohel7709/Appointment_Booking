package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO for one day-of-week's working hours — used in both request and response.
 * Supports multiple sessions per day (e.g., 10:00-13:00 and 16:00-20:00).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Working-hours definition for a single day of the week")
public class DayScheduleDto {

    @Schema(description = "Day of the week", example = "MONDAY")
    @NotNull(message = "Day of week is required")
    private DayOfWeek dayOfWeek;

    @Schema(description = "Whether the doctor works on this day", example = "true")
    private boolean working;

    @Schema(description = "Working sessions for this day (one or more time ranges)")
    @Valid
    @Builder.Default
    private List<SessionDto> sessions = new ArrayList<>();

    /**
     * DTO for a single working session within a day.
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "A working time range within a day")
    public static class SessionDto {

        @Schema(description = "Start time (HH:mm)", example = "09:00")
        @JsonFormat(pattern = "HH:mm")
        private String startTime;

        @Schema(description = "End time (HH:mm) — exclusive", example = "12:00")
        @JsonFormat(pattern = "HH:mm")
        private String endTime;
    }
}
