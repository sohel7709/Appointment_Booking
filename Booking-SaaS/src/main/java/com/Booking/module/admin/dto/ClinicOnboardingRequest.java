package com.Booking.module.admin.dto;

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

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for onboarding a new clinic along with its admin")
public class ClinicOnboardingRequest {

    // --- Clinic Information ---
    @Schema(description = "Display name of the clinic", example = "Sunrise Dental Care")
    @NotBlank(message = "Clinic name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String clinicName;

    @Schema(description = "Unique URL slug (lowercase, letters, digits, hyphens)", example = "sunrise-dental-mumbai")
    @NotBlank(message = "Slug is required")
    @Size(min = 3, max = 80, message = "Slug must be between 3 and 80 characters")
    @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$",
             message = "Slug must contain only lowercase letters, digits, and hyphens, and cannot start or end with a hyphen")
    private String slug;

    @Schema(description = "Clinic contact phone number", example = "+91-9876543210")
    @NotBlank(message = "Clinic phone is required")
    private String clinicPhone;

    @Schema(description = "Clinic contact email address", example = "info@sunrisedental.com")
    @NotBlank(message = "Clinic email is required")
    @Email(message = "Clinic email must be a valid email address")
    private String clinicEmail;

    @Schema(description = "Full address of the clinic", example = "{\"street\":\"123 Main St\", \"city\":\"NY\"}")
    @NotNull(message = "Address is required")
    private Object address;

    @Schema(description = "Description of the clinic", example = "A premium dental care clinic.")
    private String description;

    @Schema(description = "Subscription plan", example = "FREE", allowableValues = {"FREE", "STARTER", "PROFESSIONAL"})
    private String subscriptionPlan;

    // --- Admin Information ---
    @Schema(description = "Admin first name", example = "John")
    @NotBlank(message = "Admin first name is required")
    private String firstName;

    @Schema(description = "Admin last name", example = "Doe")
    @NotBlank(message = "Admin last name is required")
    private String lastName;

    @Schema(description = "Admin email address", example = "admin@sunrise.com")
    @NotBlank(message = "Admin email is required")
    @Email(message = "Admin email must be a valid email address")
    private String adminEmail;

    @Schema(description = "Admin initial password", example = "TemporaryPassword123!")
    @NotBlank(message = "Admin password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String adminPassword;
}
