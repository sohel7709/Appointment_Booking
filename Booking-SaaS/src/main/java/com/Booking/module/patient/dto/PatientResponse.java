package com.Booking.module.patient.dto;

import com.Booking.common.enums.Gender;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Response DTO for a Patient record (patient profile).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Patient profile response")
public class PatientResponse {

    @Schema(description = "Patient ID", example = "665a1f3c8e4b0d2a1f3c8e4b")
    private String id;

    @Schema(description = "Clinic ID this patient belongs to", example = "64a1f3c8e4b0d2a1f3c8e4b0")
    private String clinicId;

    @Schema(description = "Full name of the patient", example = "Aisha Khan")
    private String name;

    @Schema(description = "Mobile number", example = "+919876543210")
    private String mobile;

    @Schema(description = "Email address", example = "aisha.khan@example.com")
    private String email;

    @Schema(description = "Biological sex", example = "FEMALE")
    private Gender gender;

    @Schema(description = "Date of birth", example = "1990-05-14")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dob;

    @Schema(description = "Clinical notes", example = "Allergic to penicillin.")
    private String notes;

    @Schema(description = "Record creation timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Record last-updated timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}
