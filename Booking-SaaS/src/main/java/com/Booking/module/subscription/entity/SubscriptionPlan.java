package com.Booking.module.subscription.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.BillingCycle;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

/**
 * MongoDB document representing a subscription plan available to clinics.
 *
 * Collection: subscription_plans
 */
@Document(collection = "subscription_plans")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class SubscriptionPlan extends Auditable {

    @Id
    private String id;

    @Indexed(unique = true)
    private String name;

    private String description;

    private double price;

    @Builder.Default
    private BillingCycle billingCycle = BillingCycle.MONTHLY;

    /** Feature bullet points displayed on the plan card. */
    @Builder.Default
    private List<String> features = new ArrayList<>();

    /** Maximum number of doctors allowed. -1 means unlimited. */
    @Builder.Default
    private int maxDoctors = 5;

    /** Maximum appointments per month. -1 means unlimited. */
    @Builder.Default
    private int maxAppointmentsPerMonth = 100;

    /** Number of free trial days. 0 means no trial. */
    @Builder.Default
    private int trialDays = 0;

    @Builder.Default
    private boolean active = true;
}
