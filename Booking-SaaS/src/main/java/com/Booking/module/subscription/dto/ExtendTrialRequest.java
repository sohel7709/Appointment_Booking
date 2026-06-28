package com.Booking.module.subscription.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to extend a clinic trial period")
public class ExtendTrialRequest {

    @Min(value = 1, message = "days must be at least 1")
    @Schema(description = "Number of additional days to add to the trial", example = "14")
    private int days;
}
