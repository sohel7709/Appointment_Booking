package com.Booking.module.subscription.dto;

import com.Booking.common.enums.BillingCycle;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request body for creating or updating a subscription plan")
public class SubscriptionPlanRequest {

    @NotBlank(message = "Plan name is required")
    @Size(max = 100, message = "Plan name must be at most 100 characters")
    @Schema(description = "Unique plan name", example = "Premium")
    private String name;

    @NotBlank(message = "Description is required")
    @Size(max = 500, message = "Description must be at most 500 characters")
    @Schema(description = "Plan description shown to clinics")
    private String description;

    @Min(value = 0, message = "Price must be 0 or more")
    @Schema(description = "Price in USD", example = "49.99")
    private double price;

    @NotNull(message = "Billing cycle is required")
    @Schema(description = "Billing frequency", example = "MONTHLY")
    private BillingCycle billingCycle;

    @Schema(description = "Feature bullet points", example = "[\"Unlimited appointments\", \"Priority support\"]")
    @Builder.Default
    private List<String> features = new ArrayList<>();

    @Min(value = -1, message = "maxDoctors must be -1 (unlimited) or greater")
    @Schema(description = "Max doctors allowed. -1 = unlimited", example = "10")
    private int maxDoctors;

    @Min(value = -1, message = "maxAppointmentsPerMonth must be -1 (unlimited) or greater")
    @Schema(description = "Max appointments per month. -1 = unlimited", example = "500")
    private int maxAppointmentsPerMonth;

    @Min(value = 0, message = "trialDays must be 0 or more")
    @Schema(description = "Free trial days. 0 = no trial", example = "14")
    private int trialDays;

    @JsonProperty("isActive")
    @Schema(description = "Whether the plan is visible to new subscribers", example = "true")
    private boolean isActive;
}
