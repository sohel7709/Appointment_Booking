package com.Booking.module.service.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.service.dto.ServiceRequest;
import com.Booking.module.service.dto.ServiceResponse;
import com.Booking.module.service.service.ServiceService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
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

import java.util.Map;

/**
 * Context-aware Service endpoints — clinicId is auto-resolved from the JWT token.
 * <p>
 * Base paths:
 * <ul>
 *   <li>{@code /services/context} — list (GET) and create (POST)</li>
 *   <li>{@code /services/{id}} — get, update, activate/deactivate, delete by ID</li>
 * </ul>
 * <p>
 * This is the primary endpoint used by the frontend dashboard and reception views
 * where the clinic context is already known from authentication.
 */
@RestController
@RequestMapping("/services")
@RequiredArgsConstructor
@Tag(name = "Service Management (Context)", description = "Service APIs — clinicId auto-resolved from JWT")
@SecurityRequirement(name = "BearerAuth")
public class ServiceContextController {

    private final ServiceService serviceService;

    /**
     * Resolves the clinic ID from the JWT token via {@link ClinicContext}.
     */
    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException(
                    "Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /services/context — List all services (paginated)
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/context")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "List all services (paginated, context-aware)",
            description = "Returns all non-deleted services for the clinic resolved from JWT. " +
                          "Supports standard Spring page/size/sort parameters. " +
                          "Optionally filter by isActive=true or isActive=false."
    )
    public ResponseEntity<ApiResponse<Page<ServiceResponse>>> getAll(
            @RequestParam(required = false) Boolean isActive,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {

        String clinicId = resolveClinicId();

        if (isActive != null) {
            return ResponseEntity.ok(
                    ApiResponse.success("Services retrieved successfully",
                            serviceService.getByStatus(clinicId, isActive, pageable)));
        }

        return ResponseEntity.ok(
                ApiResponse.success("Services retrieved successfully",
                        serviceService.getAll(clinicId, pageable)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /services/context — Create a new service
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/context")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Create a new service (context-aware)",
            description = "Creates a service for the clinic resolved from JWT. " +
                          "Names must be unique within the clinic."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> create(
            @Valid @RequestBody ServiceRequest request) {

        String clinicId = resolveClinicId();
        ServiceResponse response = serviceService.create(clinicId, request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Service created successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /services/{id} — Get service by ID
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(
            summary = "Get service by ID (context-aware)",
            description = "Retrieves a single service scoped to the clinic resolved from JWT."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> getById(@PathVariable String id) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(
                ApiResponse.success("Service retrieved successfully",
                        serviceService.getById(clinicId, id)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /services/{id} — Update a service
    // ─────────────────────────────────────────────────────────────────────────

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Update a service (context-aware)",
            description = "Updates name, duration, price and description. clinicId is resolved from JWT."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody ServiceRequest request) {

        String clinicId = resolveClinicId();
        return ResponseEntity.ok(
                ApiResponse.success("Service updated successfully",
                        serviceService.update(clinicId, id, request)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PATCH /services/{id} — Activate / Deactivate a service
    // ─────────────────────────────────────────────────────────────────────────

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Activate or deactivate a service (context-aware)",
            description = "Send {\"isActive\": true} to activate or {\"isActive\": false} to deactivate. " +
                          "clinicId is resolved from JWT."
    )
    public ResponseEntity<ApiResponse<ServiceResponse>> toggleActive(
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {

        String clinicId = resolveClinicId();

        Object isActiveObj = body.get("isActive");
        if (isActiveObj == null) {
            throw new BadRequestException("Request body must contain 'isActive' field (true/false)");
        }

        boolean active = Boolean.parseBoolean(isActiveObj.toString());
        ServiceResponse response = active
                ? serviceService.activate(clinicId, id)
                : serviceService.deactivate(clinicId, id);

        return ResponseEntity.ok(
                ApiResponse.success(
                        active ? "Service activated successfully" : "Service deactivated successfully",
                        response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /services/{id} — Soft-delete a service
    // ─────────────────────────────────────────────────────────────────────────

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(
            summary = "Delete a service (soft, context-aware)",
            description = "Soft-deletes the service (deleted=true, active=false). " +
                          "Data is retained for audit. clinicId is resolved from JWT."
    )
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        String clinicId = resolveClinicId();
        serviceService.delete(clinicId, id);
        return ResponseEntity.ok(ApiResponse.success("Service deleted successfully", null));
    }
}
