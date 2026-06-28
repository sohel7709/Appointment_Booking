package com.Booking.module.appointment.dto;

import com.Booking.common.enums.AppointmentType;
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
import java.time.LocalTime;

/**
 * Request DTO for booking a new appointment.
 * Supports two modes:
 * <ul>
 *   <li>With {@code patientId} — use existing patient</li>
 *   <li>With {@code patientName} + {@code mobile} — find or create patient automatically</li>
 * </ul>
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Book-appointment request")
public class AppointmentRequest {

    @Schema(description = "Patient ID — use existing patient. If not provided, patientName + mobile are used to find-or-create.", example = "665a1f3c8e4b0d2a1f3c8e4b")
    private String patientId;

    @Schema(description = "Patient name (used if patientId is blank — find or create by mobile)", example = "Rahul Sharma")
    @Size(min = 2, max = 100, message = "Patient name must be between 2 and 100 characters")
    private String patientName;

    @Schema(description = "Patient mobile number (used if patientId is blank — find or create by mobile)", example = "9876543210")
    @Pattern(regexp = "^[+]?[0-9]{7,15}$", message = "Mobile must be a valid phone number (7-15 digits, optional leading +)")
    private String mobile;

    @Schema(description = "Patient gender (only used when creating a new patient)", example = "MALE")
    private Gender gender;

    @Schema(description = "Patient date of birth (only used when creating a new patient)", example = "1995-05-20")
    @Past(message = "Date of birth must be in the past")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dob;

    @Schema(description = "Doctor (User) ID", example = "664b2a1e7c3d0f1b2c3d4e5f")
    @NotBlank(message = "Doctor ID is required")
    private String doctorId;

    @Schema(description = "Service ID (optional — defaults to 'General' if not provided)", example = "663a3b4c5d6e7f8a9b0c1d2e")
    private String serviceId;

    @Schema(description = "Appointment type", example = "WALK_IN")
    private AppointmentType appointmentType;

    @Schema(description = "Appointment date (yyyy-MM-dd)", example = "2026-07-15")
    @NotNull(message = "Appointment date is required")
    @FutureOrPresent(message = "Appointment date must be today or in the future")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate appointmentDate;

    @Schema(description = "Start time (HH:mm)", example = "09:00")
    @NotNull(message = "Start time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;

    @Schema(description = "End time (HH:mm)", example = "09:30")
    @NotNull(message = "End time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;

    @Schema(description = "Optional remarks / chief complaint", example = "Tooth pain on lower-left molar")
    private String remarks;
}