package com.Booking.module.clinic.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.ClinicStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MongoDB document representing a multi-tenant clinic.
 * <p>
 * Each clinic is a tenant partition — all clinic-scoped entities reference this id.
 * Managed exclusively by SUPER_ADMIN.
 *
 * Collection: clinics
 */
@Document(collection = "clinics")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Clinic extends Auditable {

    @Id
    private String id;

    /** Display name of the clinic. */
    @Indexed
    private String name;

    /**
     * URL-friendly unique identifier — e.g. "sunrise-dental-mumbai".
     * Used in sub-domain routing and deep links.
     */
    @Indexed(unique = true)
    private String slug;

    /** URL or path to the clinic logo image. */
    private String logo;

    private String phone;
    private String email;

    /** Full address string — street, city, state, country, postal code. */
    private String address;

    @Builder.Default
    private ClinicStatus status = ClinicStatus.ACTIVE;

    private LocalDateTime trialEndsAt;

    /**
     * Subscription plan name — e.g. "FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE".
     */
    @Builder.Default
    private String subscriptionPlan = "FREE";

    /**
     * Google review URL used in the post-treatment review request (WhatsApp spec §6.4).
     * Sent verbatim to patients as the review link.
     */
    private String googleReviewUrl;

    /**
     * Monthly WhatsApp message quota for this clinic (WhatsApp spec §4.4, §11).
     * Derived from the subscription plan; enforced by the dispatch worker before send.
     */
    @Builder.Default
    private int whatsappQuota = 500;
}
