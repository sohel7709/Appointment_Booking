package com.Booking.module.availability.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request to update the slot duration for a doctor.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Slot duration update request")
public class SlotDurationRequest {

    @Min(value = 15, message = "Slot duration must be at least 15")
    @Max(value = 60, message = "Slot duration must not exceed 60")
    @Schema(description = "Slot duration in minutes. Allowed: 15, 30, 45, 60", example = "30")
    private int slotDuration;
}
