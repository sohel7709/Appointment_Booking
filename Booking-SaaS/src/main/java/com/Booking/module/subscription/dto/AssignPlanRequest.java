package com.Booking.module.subscription.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to assign a subscription plan to a clinic")
public class AssignPlanRequest {

    @NotBlank(message = "planId is required")
    @Schema(description = "ID of the subscription plan to assign", example = "64a1b2c3d4e5f6a7b8c9d0e1")
    private String planId;
}
