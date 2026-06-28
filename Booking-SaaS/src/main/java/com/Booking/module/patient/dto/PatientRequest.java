package com.Booking.module.patient.dto;

import com.Booking.common.enums.Gender;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * Request DTO for creating or updating a Patient.
 * clinicId is optional — auto-resolved from JWT token when not sent in body.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for creating or updating a patient")
public class PatientRequest {

    @Schema(description = "Clinic ID (optional — auto-resolved from JWT if not provided)", example = "clinic-uuid")
    private String clinicId;

    @Schema(description = "Full name of the patient", example = "Aisha Khan")
    @NotBlank(message = "Patient name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String name;

    @Schema(description = "Mobile number", example = "+919876543210")
    @NotBlank(message = "Mobile number is required")
    @Pattern(regexp = "^[+]?[0-9]{7,15}$", message = "Mobile must be a valid phone number (7-15 digits, optional leading +)")
    private String mobile;

    @Schema(description = "Email address", example = "aisha.khan@example.com")
    @Email(message = "Email must be a valid email address")
    private String email;

    @Schema(description = "Biological sex", example = "FEMALE")
    private Gender gender;

    @Schema(description = "Date of birth (yyyy-MM-dd)", example = "1990-05-14")
    @Past(message = "Date of birth must be in the past")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dob;

    @Schema(description = "Clinical notes — allergies, medical history, etc.",
            example = "Allergic to penicillin. History of hypertension.")
    @Size(max = 1000, message = "Notes must not exceed 1000 characters")
    private String notes;
}
