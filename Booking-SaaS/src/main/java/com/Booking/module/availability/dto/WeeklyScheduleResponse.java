package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.List;

/**
 * Response DTO for the weekly schedule — matches the frontend contract.
 * dayOfWeek: 0=Sunday through 6=Saturday.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Weekly schedule for a doctor")
public class WeeklyScheduleResponse {

    @Schema(description = "Schedule entry ID", example = "uuid")
    private String id;

    @Schema(description = "Doctor ID", example = "uuid")
    private String doctorId;

    @Schema(description = "Day of week: 0=Sunday, 1=Monday ... 6=Saturday", example = "1")
    private int dayOfWeek;

    @Schema(description = "Whether the doctor is available on this day", example = "true")
    private boolean isAvailable;

    @Schema(description = "Working time slots for this day")
    private List<SlotEntry> slots;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "A working-time range within a day")
    public static class SlotEntry {
        @Schema(description = "Slot entry ID", example = "uuid")
        private String id;

        @Schema(description = "Start time (HH:mm)", example = "09:00")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime startTime;

        @Schema(description = "End time (HH:mm)", example = "12:00")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime endTime;
    }
}
