package com.Booking.module.clinic.controller;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.dto.ClinicRequest;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.clinic.service.ClinicService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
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
 * REST API for Clinic Management.
 *
 * All endpoints require SUPER_ADMIN role.
 *
 * API Contract:
 *   POST   /clinics                         - Create a new clinic
 *   GET    /clinics                         - List all clinics (paginated)
 *   GET    /clinics/{id}                    - Get clinic by ID
 *   GET    /clinics/slug/{slug}             - Get clinic by slug
 *   GET    /clinics/status/{status}         - Filter clinics by status (paginated)
 *   GET    /clinics/search?name=            - Search clinics by name (paginated)
 *   PUT    /clinics/{id}                    - Update clinic
 *   PATCH  /clinics/{id}/activate           - Activate clinic
 *   PATCH  /clinics/{id}/suspend            - Suspend clinic
 *   PATCH  /clinics/{id}/deactivate         - Deactivate clinic
 *   DELETE /clinics/{id}                    - Soft-delete clinic
 */
@RestController
@RequestMapping("/clinics")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Clinic Management", description = "SUPER_ADMIN/CLINIC_ADMIN — Manage clinic details and lifecycle")
public class ClinicController {

    private final ClinicService clinicService;

    // ──────────────────────── Create ────────────────────────

    @Operation(
        summary = "Create a new clinic",
        description = "Creates a new clinic in PENDING_VERIFICATION status. Slug must be globally unique."
    )
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "Clinic created successfully"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Slug already exists"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error")
    })
    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<ClinicResponse>> create(
            @Valid @RequestBody ClinicRequest request) {
        ClinicResponse response = clinicService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Clinic created successfully", response));
    }

    // ──────────────────────── Read ────────────────────────

    @Operation(summary = "List all clinics", description = "Returns a paginated list of all non-deleted clinics.")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ClinicResponse>>> getAll(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Clinics retrieved", clinicService.getAll(pageable)));
    }

    @Operation(summary = "Get clinic by ID")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Clinic found"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Clinic not found")
    })
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ClinicResponse>> getById(
            @Parameter(description = "Clinic MongoDB ID") @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic retrieved", clinicService.getById(id)));
    }

    @Operation(
        summary = "Check slug availability",
        description = "Returns available:true if the slug is free to use. Pass excludeId when editing an existing clinic so its own slug is not flagged as taken."
    )
    @GetMapping("/slug/available")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> checkSlugAvailability(
            @Parameter(description = "Slug to check", example = "sunrise-dental-mumbai")
            @RequestParam String slug,
            @Parameter(description = "Clinic ID to exclude (edit flow only)")
            @RequestParam(required = false) String excludeId) {
        boolean available = clinicService.isSlugAvailable(slug, excludeId);
        java.util.Map<String, Object> result = java.util.Map.of(
                "slug", slug,
                "available", available
        );
        String message = available ? "Slug is available" : "Slug is already taken";
        return ResponseEntity.ok(ApiResponse.ok(message, result));
    }

    @Operation(summary = "Get clinic by slug")
    @GetMapping("/slug/{slug}")
    public ResponseEntity<ApiResponse<ClinicResponse>> getBySlug(
            @Parameter(description = "Unique URL slug", example = "sunrise-dental-mumbai") @PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic retrieved", clinicService.getBySlug(slug)));
    }

    @Operation(summary = "Filter clinics by status", description = "Returns a paginated list filtered by ClinicStatus.")
    @GetMapping("/status/{status}")
    public ResponseEntity<ApiResponse<Page<ClinicResponse>>> getByStatus(
            @Parameter(description = "Clinic status", schema = @Schema(implementation = ClinicStatus.class))
            @PathVariable ClinicStatus status,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Clinics retrieved", clinicService.getByStatus(status, pageable)));
    }

    @Operation(summary = "Search clinics by name", description = "Case-insensitive partial name search with pagination.")
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Page<ClinicResponse>>> search(
            @Parameter(description = "Name search term", example = "sunrise") @RequestParam String name,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Clinics retrieved", clinicService.searchByName(name, pageable)));
    }

    // ──────────────────────── Update ────────────────────────

    @Operation(summary = "Update clinic details", description = "Updates all mutable fields. Validates slug uniqueness.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Clinic updated"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Clinic not found"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Slug already taken by another clinic")
    })
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ClinicResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody ClinicRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic updated successfully", clinicService.update(id, request)));
    }

    // ──────────────────────── Lifecycle ────────────────────────

    @Operation(summary = "Activate a clinic", description = "Changes status to ACTIVE.")
    @PatchMapping("/{id}/activate")
    public ResponseEntity<ApiResponse<ClinicResponse>> activate(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic activated successfully", clinicService.activate(id)));
    }

    @Operation(summary = "Suspend a clinic", description = "Changes status to SUSPENDED. Prevents new bookings.")
    @PatchMapping("/{id}/suspend")
    public ResponseEntity<ApiResponse<ClinicResponse>> suspend(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic suspended successfully", clinicService.suspend(id)));
    }

    @Operation(summary = "Deactivate a clinic", description = "Changes status to SUSPENDED.")
    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<ApiResponse<ClinicResponse>> deactivate(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic deactivated successfully", clinicService.deactivate(id)));
    }

    @Operation(summary = "Update clinic subscription plan")
    @PatchMapping("/{id}/plan")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<ClinicResponse>> updatePlan(
            @PathVariable String id,
            @RequestParam String plan) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic plan updated", clinicService.updatePlan(id, plan)));
    }

    @Operation(summary = "Extend clinic trial period")
    @PatchMapping("/{id}/extend-trial")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<ClinicResponse>> extendTrial(
            @PathVariable String id,
            @RequestParam int days) {
        return ResponseEntity.ok(ApiResponse.ok("Clinic trial extended", clinicService.extendTrial(id, days)));
    }

    @Operation(summary = "Soft-delete a clinic", description = "Marks clinic as deleted. Does not remove from database.")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        clinicService.softDelete(id);
        return ResponseEntity.ok(ApiResponse.ok("Clinic deleted successfully"));
    }
}
