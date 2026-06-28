package com.Booking.module.patient.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.patient.dto.PatientRequest;
import com.Booking.module.patient.dto.PatientResponse;
import com.Booking.module.patient.service.PatientService;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for Patient Management.
 *
 * <p>All routes are prefixed with {@code /patients/clinics/{clinicId}} so the
 * clinic identifier is always in the path — providing clear multi-tenant isolation
 * at the routing level.
 *
 * <p>Access is open to all authenticated clinic staff (SUPER_ADMIN, CLINIC_ADMIN,
 * DOCTOR, RECEPTIONIST). Delete is restricted to SUPER_ADMIN and CLINIC_ADMIN.
 */
@RestController
@RequestMapping("/patients/clinics/{clinicId}")
@RequiredArgsConstructor
@Tag(name = "Patient Management", description = "Create, update, search and profile APIs for clinic patients")
@SecurityRequirement(name = "BearerAuth")
public class PatientController {

    private final PatientService patientService;

    // ─────────────────────────────────────────────────────────────────────────
    // Create
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Register a new patient",
            description = "Creates a patient record associated with the specified clinic."
    )
    public ResponseEntity<ApiResponse<PatientResponse>> create(
            @Parameter(description = "Clinic ID", required = true)
            @PathVariable String clinicId,

            @Valid @RequestBody PatientRequest request) {

        PatientResponse response = patientService.create(clinicId, request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Patient registered successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Patient Profile
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Get patient profile",
            description = "Returns the full profile for a single patient, scoped to the clinic."
    )
    public ResponseEntity<ApiResponse<PatientResponse>> getById(
            @PathVariable String clinicId,
            @PathVariable String patientId) {

        return ResponseEntity.ok(
                ApiResponse.success("Patient retrieved successfully",
                        patientService.getById(clinicId, patientId)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Paginated list
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "List all patients (paginated)",
            description = "Returns all non-deleted patients for a clinic. Supports Spring page/size/sort."
    )
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> getAll(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Patients retrieved successfully",
                        patientService.getAll(clinicId, pageable)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Search
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/search/name")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Search patients by name",
            description = "Case-insensitive partial-match search on patient name within the clinic."
    )
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> searchByName(
            @PathVariable String clinicId,
            @Parameter(description = "Name keyword to search for", example = "Aisha")
            @RequestParam String query,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Patients retrieved successfully",
                        patientService.searchByName(clinicId, query, pageable)));
    }

    @GetMapping("/search/mobile")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Search patients by mobile",
            description = "Partial-match search on mobile number using the (clinicId, mobile) compound index."
    )
    public ResponseEntity<ApiResponse<Page<PatientResponse>>> searchByMobile(
            @PathVariable String clinicId,
            @Parameter(description = "Partial or full mobile number", example = "98765")
            @RequestParam String mobile,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Patients retrieved successfully",
                        patientService.searchByMobile(clinicId, mobile, pageable)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Update
    // ─────────────────────────────────────────────────────────────────────────

    @PutMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Update patient details",
            description = "Updates name, mobile, email, gender, dob and notes. clinicId is immutable."
    )
    public ResponseEntity<ApiResponse<PatientResponse>> update(
            @PathVariable String clinicId,
            @PathVariable String patientId,
            @Valid @RequestBody PatientRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success("Patient updated successfully",
                        patientService.update(clinicId, patientId, request)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Delete (soft)
    // ─────────────────────────────────────────────────────────────────────────

    @DeleteMapping("/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Delete a patient (soft)",
            description = "Soft-deletes the patient record (deleted=true). Data is retained for audit."
    )
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String clinicId,
            @PathVariable String patientId) {

        patientService.delete(clinicId, patientId);
        return ResponseEntity.ok(ApiResponse.success("Patient deleted successfully", null));
    }
}
