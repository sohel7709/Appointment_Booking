package com.Booking.module.clinic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for creating or updating a Clinic.
 * Used by SUPER_ADMIN only.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for creating or updating a clinic")
public class ClinicRequest {

    @Schema(description = "Display name of the clinic", example = "Sunrise Dental Care")
    @NotBlank(message = "Clinic name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String clinicName;

    /**
     * URL-friendly unique slug.
     * Must be lowercase letters, digits and hyphens only.
     * E.g. "sunrise-dental-mumbai"
     */
    @Schema(description = "Unique URL slug (lowercase, letters, digits, hyphens)", example = "sunrise-dental-mumbai")
    @NotBlank(message = "Slug is required")
    @Size(min = 3, max = 80, message = "Slug must be between 3 and 80 characters")
    @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$",
             message = "Slug must contain only lowercase letters, digits, and hyphens, and cannot start or end with a hyphen")
    private String slug;

    @Schema(description = "Contact phone number", example = "+91-9876543210")
    @NotBlank(message = "Phone is required")
    private String phone;

    @Schema(description = "Contact email address", example = "info@sunrisedental.com")
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be a valid email address")
    private String email;

    @Schema(description = "Full address of the clinic", example = "{\"street\":\"123 Main St\", \"city\":\"NY\"}")
    @NotNull(message = "Address is required")
    private Object address;

    @Schema(description = "Subscription plan", example = "STARTER", allowableValues = {"FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"})
    private String subscriptionPlan;
}
