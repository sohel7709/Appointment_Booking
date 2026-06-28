package com.Booking.module.treatment.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.treatment.dto.TreatmentRequest;
import com.Booking.module.treatment.dto.TreatmentResponse;
import com.Booking.module.treatment.service.TreatmentService;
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

@RestController
@RequestMapping("/treatments")
@RequiredArgsConstructor
@Tag(name = "Treatments", description = "Treatment catalog management APIs")
@SecurityRequirement(name = "BearerAuth")
public class TreatmentController {

    private final TreatmentService treatmentService;

    @Operation(summary = "Create a new treatment")
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<TreatmentResponse>> create(@Valid @RequestBody TreatmentRequest request) {
        TreatmentResponse response = treatmentService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Treatment created successfully", response));
    }

    @Operation(summary = "Get treatment by ID")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<TreatmentResponse>> getById(@PathVariable String id) {
        TreatmentResponse response = treatmentService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok("Treatment retrieved successfully", response));
    }

    @Operation(summary = "List treatments by clinic (paginated)")
    @GetMapping("/clinic/{clinicId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<TreatmentResponse>>> getByClinic(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<TreatmentResponse> response = treatmentService.getByClinic(clinicId, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Treatments retrieved successfully", response));
    }

    @Operation(summary = "List treatments by category")
    @GetMapping("/clinic/{clinicId}/category/{category}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<TreatmentResponse>>> getByCategory(
            @PathVariable String clinicId,
            @PathVariable String category,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<TreatmentResponse> response = treatmentService.getByClinicAndCategory(clinicId, category, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Treatments retrieved successfully", response));
    }

    @Operation(summary = "Search treatments by name")
    @GetMapping("/clinic/{clinicId}/search")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<TreatmentResponse>>> searchByName(
            @PathVariable String clinicId,
            @RequestParam String query,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<TreatmentResponse> response = treatmentService.searchByName(clinicId, query, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Treatments retrieved successfully", response));
    }

    @Operation(summary = "List active treatments only")
    @GetMapping("/clinic/{clinicId}/active")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<TreatmentResponse>>> getActive(
            @PathVariable String clinicId,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<TreatmentResponse> response = treatmentService.getActive(clinicId, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Active treatments retrieved successfully", response));
    }

    @Operation(summary = "Update a treatment")
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<TreatmentResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody TreatmentRequest request) {
        TreatmentResponse response = treatmentService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Treatment updated successfully", response));
    }

    @Operation(summary = "Soft-delete a treatment")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Void>> softDelete(@PathVariable String id) {
        treatmentService.softDelete(id);
        return ResponseEntity.ok(ApiResponse.ok("Treatment deleted successfully"));
    }
}