package com.Booking.module.publicbooking.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Public-facing working hours response.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Clinic working hours response")
public class PublicWorkingHoursResponse {

    @Schema(description = "List of working days with hours")
    private List<WorkingDayResponse> days;

    @Schema(description = "List of holiday dates", example = "[\"2024-12-25\", \"2024-12-26\"]")
    private List<String> holidays;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Working day entry")
    public static class WorkingDayResponse {
        @Schema(description = "Day of week", example = "MONDAY")
        private String dayOfWeek;

        @Schema(description = "Start time", example = "09:00")
        private String startTime;

        @Schema(description = "End time", example = "17:00")
        private String endTime;

        @Schema(description = "Break start time", example = "13:00")
        private String breakStart;

        @Schema(description = "Break end time", example = "14:00")
        private String breakEnd;
    }
}