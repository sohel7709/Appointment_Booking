package com.Booking.module.appointment.controller;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.dto.CompleteAppointmentRequest;
import com.Booking.module.appointment.dto.RescheduleRequest;
import com.Booking.module.appointment.service.AppointmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/**
 * REST controller for the Appointment Engine.
 *
 * <p>All routes are prefixed with {@code /clinics/{clinicId}/appointments} to enforce
 * multi-tenant isolation at the routing level.
 */
@RestController
@RequestMapping("/clinics/{clinicId}/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointment Engine", description = "Book, confirm, reschedule, cancel and complete appointments")
@SecurityRequirement(name = "BearerAuth")
public class AppointmentController {

    private final AppointmentService appointmentService;

    // ── Book ─────────────────────────────────────────────────────────────────

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Book a new appointment",
               description = "Validates slot availability, resolves participant names, saves with PENDING status.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> book(
            @Parameter(description = "Clinic ID", required = true)
            @PathVariable String clinicId,
            @Valid @RequestBody AppointmentRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Appointment booked successfully",
                        appointmentService.book(clinicId, request)));
    }

    // ── Get by ID ────────────────────────────────────────────────────────────

    @GetMapping("/{appointmentId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get appointment by ID",
               description = "Returns the full appointment record scoped to the clinic.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> getById(
            @PathVariable String clinicId,
            @PathVariable String appointmentId) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointment retrieved successfully",
                        appointmentService.getById(clinicId, appointmentId)));
    }

    // ── List by clinic ───────────────────────────────────────────────────────

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by clinic (paginated)",
               description = "Returns all non-deleted appointments for a clinic, sorted by date descending.")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByClinic(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointments retrieved successfully",
                        appointmentService.getByClinic(clinicId, pageable)));
    }

    // ── List by patient ──────────────────────────────────────────────────────

    @GetMapping("/patients/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by patient",
               description = "Returns appointment history for a patient within the clinic.")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByPatient(
            @PathVariable String clinicId,
            @PathVariable String patientId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointments retrieved successfully",
                        appointmentService.getByPatient(clinicId, patientId, pageable)));
    }

    // ── List by doctor ───────────────────────────────────────────────────────

    @GetMapping("/doctors/{doctorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by doctor",
               description = "Returns all appointments for a doctor within the clinic.")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByDoctor(
            @PathVariable String clinicId,
            @PathVariable String doctorId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointments retrieved successfully",
                        appointmentService.getByDoctor(clinicId, doctorId, pageable)));
    }

    // ── List by date ─────────────────────────────────────────────────────────

    @GetMapping("/date/{date}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by date",
               description = "Returns all appointments for a specific calendar date within the clinic.")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByDate(
            @PathVariable String clinicId,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @PageableDefault(size = 50, sort = "startTime", direction = Sort.Direction.ASC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointments retrieved successfully",
                        appointmentService.getByDate(clinicId, date, pageable)));
    }

    // ── List by status ───────────────────────────────────────────────────────

    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by status",
               description = "Returns all appointments with a given status within the clinic.")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByStatus(
            @PathVariable String clinicId,
            @PathVariable AppointmentStatus status,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointments retrieved successfully",
                        appointmentService.getByStatus(clinicId, status, pageable)));
    }

    // ── Confirm ──────────────────────────────────────────────────────────────

    @PatchMapping("/{appointmentId}/confirm")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Confirm an appointment",
               description = "Transitions status from PENDING to CONFIRMED.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> confirm(
            @PathVariable String clinicId,
            @PathVariable String appointmentId) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointment confirmed successfully",
                        appointmentService.confirm(clinicId, appointmentId)));
    }

    // ── Reschedule ───────────────────────────────────────────────────────────

    @PatchMapping("/{appointmentId}/reschedule")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Reschedule an appointment",
               description = "Updates date/time and re-validates slot availability to prevent double booking.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> reschedule(
            @PathVariable String clinicId,
            @PathVariable String appointmentId,
            @Valid @RequestBody RescheduleRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointment rescheduled successfully",
                        appointmentService.reschedule(clinicId, appointmentId, request)));
    }

    // ── Cancel ───────────────────────────────────────────────────────────────

    @PatchMapping("/{appointmentId}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Cancel an appointment",
               description = "Transitions status to CANCELLED with an optional reason.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> cancel(
            @PathVariable String clinicId,
            @PathVariable String appointmentId,
            @RequestParam(required = false) String cancellationReason) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointment cancelled successfully",
                        appointmentService.cancel(clinicId, appointmentId, cancellationReason)));
    }

    // ── Complete ─────────────────────────────────────────────────────────────

    @PatchMapping("/{appointmentId}/complete")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Complete an appointment with diagnosis, treatment, and follow-up",
               description = "Transitions status to COMPLETED and records clinical notes.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> complete(
            @PathVariable String clinicId,
            @PathVariable String appointmentId,
            @Valid @RequestBody(required = false) CompleteAppointmentRequest request) {

        if (request == null) {
            request = new CompleteAppointmentRequest();
        }
        return ResponseEntity.ok(
                ApiResponse.success("Appointment completed successfully",
                        appointmentService.complete(clinicId, appointmentId, request)));
    }

    // ── Mark No Show ──────────────────────────────────────────────────────────

    @PatchMapping("/{appointmentId}/no-show")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Mark appointment as no-show",
               description = "Transitions status to NO_SHOW — terminal state.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> markNoShow(
            @PathVariable String clinicId,
            @PathVariable String appointmentId) {

        return ResponseEntity.ok(
                ApiResponse.success("Appointment marked as no-show successfully",
                        appointmentService.markNoShow(clinicId, appointmentId)));
    }
}