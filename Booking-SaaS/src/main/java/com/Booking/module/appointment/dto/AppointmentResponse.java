package com.Booking.module.appointment.dto;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.enums.AppointmentType;
import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * Response DTO for an Appointment record.
 * Includes denormalized names for display purposes.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Appointment response")
public class AppointmentResponse {

    @Schema(description = "Appointment ID", example = "665a1f3c8e4b0d2a1f3c8e4b")
    private String id;

    @Schema(description = "Human-readable booking reference", example = "APT-20260626-4F8A2C")
    private String bookingReference;

    @Schema(description = "Clinic ID this appointment belongs to", example = "64a1f3c8e4b0d2a1f3c8e4b0")
    private String clinicId;

    // ── Participants ──────────────────────────────────────────────────────────
    @Schema(description = "Patient ID", example = "665a1f3c8e4b0d2a1f3c8e4b")
    private String patientId;

    @Schema(description = "Patient name (denormalized)", example = "Aisha Khan")
    private String patientName;

    @Schema(description = "Doctor (User) ID", example = "664b2a1e7c3d0f1b2c3d4e5f")
    private String doctorId;

    @Schema(description = "Doctor name (denormalized)", example = "Dr. Priya Mehta")
    private String doctorName;

    @Schema(description = "Service ID", example = "663a3b4c5d6e7f8a9b0c1d2e")
    private String serviceId;

    @Schema(description = "Service name (denormalized)", example = "Root Canal Treatment")
    private String serviceName;

    // ── Type ──────────────────────────────────────────────────────────────────
    @Schema(description = "Appointment type", example = "ONLINE_BOOKING")
    private AppointmentType appointmentType;

    // ── Timing ────────────────────────────────────────────────────────────────
    @Schema(description = "Appointment date", example = "2026-07-15")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate appointmentDate;

    @Schema(description = "Start time", example = "09:00")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;

    @Schema(description = "End time", example = "09:30")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;

    @Schema(description = "Duration in minutes", example = "30")
    private int durationMinutes;

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    @Schema(description = "Appointment status", example = "PENDING")
    private AppointmentStatus status;

    @Schema(description = "Remarks / chief complaint", example = "Tooth pain on lower-left molar")
    private String remarks;

    @Schema(description = "Cancellation reason (populated only when cancelled)")
    private String cancellationReason;

    // ── Clinical (populated on complete) ───────────────────────────────────────
    @Schema(description = "Doctor's diagnosis / findings (populated on complete)")
    private String diagnosis;

    @Schema(description = "Treatment provided during the appointment (populated on complete)")
    private String treatment;

    @Schema(description = "Follow-up after N days (e.g. 3, 7, 10, 15, 30) — populated on complete")
    private Integer followUpDays;

    // ── Audit ─────────────────────────────────────────────────────────────────
    @Schema(description = "Record creation timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Record last-updated timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}