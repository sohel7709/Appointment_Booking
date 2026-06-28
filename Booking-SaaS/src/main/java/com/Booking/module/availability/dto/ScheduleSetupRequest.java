package com.Booking.module.availability.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Request to define or replace a doctor's weekly schedule and slot duration.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Weekly schedule setup request")
public class ScheduleSetupRequest {

    @Schema(description = "List of day schedules (one entry per day of the week)")
    @NotEmpty(message = "Weekly schedule must have at least one entry")
    @Valid
    private List<DayScheduleDto> weeklySchedule;

    @Schema(description = "Slot duration in minutes. Allowed: 15, 30, 45, 60", example = "30")
    private int slotDurationMinutes = 30;
}
