package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

/**
 * A single generated time-slot returned by the slot engine.
 * Status reflects whether the slot is free or already taken.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "A generated time slot")
public class TimeSlotResponse {

    /** Allowed slot statuses. */
    public enum SlotStatus { AVAILABLE, BOOKED }

    @Schema(description = "Slot start time (HH:mm)", example = "09:00")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;

    @Schema(description = "Slot end time (HH:mm)", example = "09:30")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;

    @Schema(description = "Availability status", example = "AVAILABLE")
    private SlotStatus status;
}
