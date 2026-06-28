package com.Booking.module.subscription.dto;

import com.Booking.common.enums.BillingCycle;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Subscription plan details returned by the API")
public class SubscriptionPlanResponse {

    private String id;
    private String name;
    private String description;
    private double price;
    private BillingCycle billingCycle;
    private List<String> features;
    private int maxDoctors;
    private int maxAppointmentsPerMonth;
    private int trialDays;

    @JsonProperty("isActive")
    private boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
