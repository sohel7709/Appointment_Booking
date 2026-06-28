package com.Booking.module.service.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.service.dto.ServiceRequest;
import com.Booking.module.service.dto.ServiceResponse;
import com.Booking.module.service.service.ServiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for clinic Service management.
 *
 * <p>All routes are prefixed with {@code /services/clinics/{clinicId}} so the
 * clinic identifier is always present in the path — enabling clear multi-tenant
 * isolation at the routing level.
 *
 * <p>Access is restricted to {@code CLINIC_ADMIN} and {@code SUPER_ADMIN}.
 */
@RestController
@RequestMapping("/services/clinics/{clinicId}")
@RequiredArgsConstructor
@Tag(name = "Service Management", description = "CRUD, activate/deactivate, search and pagination for clinic services")
public class ServiceController {

    private final ServiceService serviceService;

    // ─────────────────────────────────────────────────────────────────────────
    // Create
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Create a new service",
            description = "Adds a new service to the specified clinic. Names must be unique within the clinic."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> create(
            @Parameter(description = "Clinic ID", required = true)
            @PathVariable String clinicId,

            @Valid @RequestBody ServiceRequest request) {

        ServiceResponse response = serviceService.create(clinicId, request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Service created successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read — single
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/{serviceId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get service by ID", description = "Retrieves a single service scoped to the clinic.")
    public ResponseEntity<ApiResponse<ServiceResponse>> getById(
            @PathVariable String clinicId,
            @PathVariable String serviceId) {

        return ResponseEntity.ok(
                ApiResponse.success("Service retrieved successfully",
                        serviceService.getById(clinicId, serviceId)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read — paginated listings
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "List all services (paginated)",
            description = "Returns all non-deleted services for the clinic. Supports standard Spring page/size/sort parameters."
    )
    public ResponseEntity<ApiResponse<Page<ServiceResponse>>> getAll(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Services retrieved successfully",
                        serviceService.getAll(clinicId, pageable)));
    }

    @GetMapping("/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Filter services by active status",
            description = "Returns active or inactive services. Pass `active=true` or `active=false`."
    )
    public ResponseEntity<ApiResponse<Page<ServiceResponse>>> getByStatus(
            @PathVariable String clinicId,
            @Parameter(description = "Filter by active status", example = "true")
            @RequestParam Boolean active,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Services retrieved successfully",
                        serviceService.getByStatus(clinicId, active, pageable)));
    }

    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Search services by name",
            description = "Case-insensitive partial-match search on service name within the clinic."
    )
    public ResponseEntity<ApiResponse<Page<ServiceResponse>>> search(
            @PathVariable String clinicId,
            @Parameter(description = "Search keyword", example = "canal")
            @RequestParam String query,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success("Services retrieved successfully",
                        serviceService.search(clinicId, query, pageable)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Update
    // ─────────────────────────────────────────────────────────────────────────

    @PutMapping("/{serviceId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Update a service",
            description = "Updates name, duration, price and description. clinicId is immutable."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> update(
            @PathVariable String clinicId,
            @PathVariable String serviceId,
            @Valid @RequestBody ServiceRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success("Service updated successfully",
                        serviceService.update(clinicId, serviceId, request)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Activate / Deactivate
    // ─────────────────────────────────────────────────────────────────────────

    @PatchMapping("/{serviceId}/activate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Activate a service", description = "Marks the service as active so it can be offered.")
    public ResponseEntity<ApiResponse<ServiceResponse>> activate(
            @PathVariable String clinicId,
            @PathVariable String serviceId) {

        return ResponseEntity.ok(
                ApiResponse.success("Service activated successfully",
                        serviceService.activate(clinicId, serviceId)));
    }

    @PatchMapping("/{serviceId}/deactivate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Deactivate a service", description = "Marks the service as inactive — hidden from new bookings.")
    public ResponseEntity<ApiResponse<ServiceResponse>> deactivate(
            @PathVariable String clinicId,
            @PathVariable String serviceId) {

        return ResponseEntity.ok(
                ApiResponse.success("Service deactivated successfully",
                        serviceService.deactivate(clinicId, serviceId)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Delete (soft)
    // ─────────────────────────────────────────────────────────────────────────

    @DeleteMapping("/{serviceId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Delete a service (soft)",
            description = "Soft-deletes the service (deleted=true, active=false). Data is retained for audit."
    )
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String clinicId,
            @PathVariable String serviceId) {

        serviceService.delete(clinicId, serviceId);
        return ResponseEntity.ok(ApiResponse.success("Service deleted successfully", null));
    }
}
