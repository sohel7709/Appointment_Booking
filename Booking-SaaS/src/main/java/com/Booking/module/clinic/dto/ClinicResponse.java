package com.Booking.module.clinic.dto;

import com.Booking.common.enums.ClinicStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Response DTO for Clinic.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Clinic details response")
public class ClinicResponse {

    @Schema(description = "Clinic ID", example = "64a1f3c8e4b0d2a1f3c8e4b0")
    private String id;

    @Schema(description = "Display name of the clinic", example = "Sunrise Dental Care")
    private String name;

    @Schema(description = "Unique URL slug", example = "sunrise-dental-mumbai")
    private String slug;

    @Schema(description = "Contact phone number", example = "+91-9876543210")
    private String phone;

    @Schema(description = "Contact email address", example = "info@sunrisedental.com")
    private String email;

    @Schema(description = "Full address", example = "123 Main Street, Bandra West, Mumbai, Maharashtra 400050")
    private String address;

    @Schema(description = "Current status of the clinic")
    private ClinicStatus status;

    @Schema(description = "Subscription plan")
    private SubscriptionPlanResponse subscriptionPlan;

    @Schema(description = "Whether the clinic is active", example = "true")
    private boolean isActive;

    @Schema(description = "Trial end timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime trialEndsAt;

    @Schema(description = "Timestamp when the clinic was created")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Timestamp when the clinic was last updated")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}
