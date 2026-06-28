package com.Booking.module.clinic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Subscription plan details")
public class SubscriptionPlanResponse {
    @Schema(description = "Plan name", example = "STARTER")
    private String name;
}
