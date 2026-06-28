package com.Booking.module.subscription.mapper;

import com.Booking.module.subscription.dto.SubscriptionPlanResponse;
import com.Booking.module.subscription.entity.SubscriptionPlan;
import org.springframework.stereotype.Component;

@Component
public class SubscriptionPlanMapper {

    public SubscriptionPlanResponse toResponse(SubscriptionPlan plan) {
        return SubscriptionPlanResponse.builder()
                .id(plan.getId())
                .name(plan.getName())
                .description(plan.getDescription())
                .price(plan.getPrice())
                .billingCycle(plan.getBillingCycle())
                .features(plan.getFeatures())
                .maxDoctors(plan.getMaxDoctors())
                .maxAppointmentsPerMonth(plan.getMaxAppointmentsPerMonth())
                .trialDays(plan.getTrialDays())
                .isActive(plan.isActive())
                .createdAt(plan.getCreatedAt())
                .updatedAt(plan.getUpdatedAt())
                .build();
    }
}
