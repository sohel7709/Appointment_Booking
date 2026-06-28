package com.Booking.module.publicbooking.dto;

import com.Booking.common.enums.Gender;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * Request DTO for public appointment booking.
 * Patient identity is resolved using clinicSlug + mobile.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Public appointment booking request")
public class PublicAppointmentBookingRequest {

    @NotBlank(message = "Clinic slug is required")
    @Schema(description = "Clinic URL slug", example = "smile-dental")
    private String clinicSlug;

    @NotBlank(message = "Doctor ID is required")
    @Schema(description = "Doctor ID", example = "DOC001")
    private String doctorId;

    @Schema(description = "Service ID (optional — defaults to 'General' if not provided)", example = "SER001")
    private String serviceId;

    @NotBlank(message = "Patient name is required")
    @Size(min = 2, max = 100, message = "Patient name must be between 2 and 100 characters")
    @Schema(description = "Patient full name", example = "Rahul Sharma")
    private String patientName;

    @NotBlank(message = "Mobile number is required")
    @Pattern(regexp = "^[+]?[0-9]{7,15}$", message = "Mobile must be a valid phone number (7-15 digits, optional leading +)")
    @Schema(description = "Patient mobile number", example = "9876543210")
    private String mobile;

    @Schema(description = "Patient gender", example = "MALE")
    private Gender gender;

    @Past(message = "Date of birth must be in the past")
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Schema(description = "Patient date of birth", example = "1995-05-20")
    private LocalDate dob;

    @NotNull(message = "Appointment date is required")
    @FutureOrPresent(message = "Appointment date must be today or in the future")
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Schema(description = "Appointment date", example = "2026-07-20")
    private LocalDate appointmentDate;

    @NotBlank(message = "Time slot is required")
    @Pattern(regexp = "^([01]\\d|2[0-3]):([0-5]\\d)$", message = "Slot must be in HH:mm format")
    @Schema(description = "Appointment time slot (start time)", example = "10:30")
    private String slot;

    @Size(max = 1000, message = "Remarks must not exceed 1000 characters")
    @Schema(description = "Optional remarks / chief complaint", example = "Tooth pain on lower-right molar")
    private String remarks;
}