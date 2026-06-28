package com.Booking.module.patient.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.module.patient.dto.PatientRequest;
import com.Booking.module.patient.dto.PatientResponse;
import com.Booking.module.patient.service.PatientService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Convenience endpoints that auto-resolve clinicId from the authenticated user's
 * JWT token via {@link ClinicContext}. This avoids the frontend needing to supply
 * clinicId in the URL path.
 */
@RestController
@RequestMapping("/patients")
@RequiredArgsConstructor
@Tag(name = "Patient Management (Context)", description = "Patient APIs — clinicId auto-resolved from JWT")
@SecurityRequirement(name = "BearerAuth")
public class PatientContextController {

    private final PatientService patientService;
    private final AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Register a new patient (clinicId always resolved from JWT — body field ignored)")
    public ResponseEntity<ApiResponse<PatientResponse>> create(@Valid @RequestBody PatientRequest request) {
        // Always derive clinicId from the authenticated JWT — never trust the request body.
        // Accepting clinicId from the body would allow any user to write patients into a
        // different clinic, breaking multi-tenant data isolation.
        String clinicId = resolveClinicId();
        PatientResponse response = patientService.create(clinicId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Patient registered successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List all patients (paginated, clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> getAll(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Patients retrieved successfully",
                patientService.getAll(clinicId, pageable)));
    }

    @GetMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get patient by ID (clinicId from JWT)")
    public ResponseEntity<ApiResponse<PatientResponse>> getById(@PathVariable String patientId) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Patient retrieved successfully",
                patientService.getById(clinicId, patientId)));
    }

    @PutMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Update patient (clinicId from JWT)")
    public ResponseEntity<ApiResponse<PatientResponse>> update(@PathVariable String patientId,
                                                                @Valid @RequestBody PatientRequest request) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Patient updated successfully",
                patientService.update(clinicId, patientId, request)));
    }

    @DeleteMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Delete patient (soft, clinicId from JWT)")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String patientId) {
        String clinicId = resolveClinicId();
        patientService.delete(clinicId, patientId);
        return ResponseEntity.ok(ApiResponse.success("Patient deleted successfully", null));
    }

    @GetMapping("/search/name")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Search patients by name (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> searchByName(
            @RequestParam String query,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Patients retrieved successfully",
                patientService.searchByName(clinicId, query, pageable)));
    }

    @GetMapping("/search/mobile")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Search patients by mobile (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> searchByMobile(
            @RequestParam String mobile,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Patients retrieved successfully",
                patientService.searchByMobile(clinicId, mobile, pageable)));
    }

    @GetMapping("/{patientId}/appointments")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get appointments for a patient (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<com.Booking.module.appointment.dto.AppointmentResponse>>> getPatientAppointments(
            @PathVariable String patientId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByPatient(clinicId, patientId, pageable)));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}