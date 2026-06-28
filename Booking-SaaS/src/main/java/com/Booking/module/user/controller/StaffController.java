package com.Booking.module.user.controller;

import com.Booking.common.enums.Role;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.user.dto.StaffCreateRequest;
import com.Booking.module.user.dto.StaffResponse;
import com.Booking.module.user.dto.StaffUpdateRequest;
import com.Booking.module.user.service.StaffService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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
 * REST API for Staff Management (DOCTOR and RECEPTIONIST).
 * <p>
 * All endpoints are scoped to a clinic via the {clinicId} path segment.
 * SUPER_ADMIN can manage any clinic. CLINIC_ADMIN can only manage their own clinic
 * (enforced at the service layer via JWT-derived clinicId comparison).
 *
 * API Contract:
 *   POST   /staff/clinics/{clinicId}                    - Create staff member
 *   GET    /staff/clinics/{clinicId}                    - List all staff (paginated)
 *   GET    /staff/clinics/{clinicId}/{id}               - Get staff by ID
 *   GET    /staff/clinics/{clinicId}/role/{role}        - Filter by role
 *   GET    /staff/clinics/{clinicId}/status?active=     - Filter by active status
 *   GET    /staff/clinics/{clinicId}/search?query=      - Search by name or email
 *   PUT    /staff/clinics/{clinicId}/{id}               - Update staff
 *   PATCH  /staff/clinics/{clinicId}/{id}/enable        - Enable staff account
 *   PATCH  /staff/clinics/{clinicId}/{id}/disable       - Disable staff account
 *   DELETE /staff/clinics/{clinicId}/{id}               - Soft-delete staff
 */
@RestController
@RequestMapping("/staff/clinics/{clinicId}")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Management", description = "Manage clinic staff (DOCTOR and RECEPTIONIST) — CLINIC_ADMIN / SUPER_ADMIN only")
public class StaffController {

    private final StaffService staffService;

    // ──────────────────────── Create ────────────────────────

    @Operation(
        summary = "Create a new staff member",
        description = "Creates a DOCTOR or RECEPTIONIST account for the specified clinic. " +
                      "clinicId in the path is the authoritative source — request body clinicId is ignored."
    )
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "Staff created successfully"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error or invalid role"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Email already exists in this clinic")
    })
    @PostMapping
    public ResponseEntity<ApiResponse<StaffResponse>> create(
            @Parameter(description = "Clinic ID", required = true) @PathVariable String clinicId,
            @Valid @RequestBody StaffCreateRequest request) {
        StaffResponse response = staffService.create(clinicId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Staff member created successfully", response));
    }

    // ──────────────────────── Read ────────────────────────

    @Operation(summary = "List all staff", description = "Returns a paginated list of all DOCTOR and RECEPTIONIST accounts in the clinic.")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> getAll(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully",
                staffService.getAll(clinicId, pageable)));
    }

    @Operation(summary = "Get staff member by ID")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Staff found"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Staff not found in this clinic")
    })
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffResponse>> getById(
            @PathVariable String clinicId,
            @Parameter(description = "Staff user ID") @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully",
                staffService.getById(clinicId, id)));
    }

    @Operation(summary = "Filter staff by role", description = "Returns paginated staff filtered by DOCTOR or RECEPTIONIST.")
    @GetMapping("/role/{role}")
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> getByRole(
            @PathVariable String clinicId,
            @Parameter(description = "Staff role", schema = @Schema(allowableValues = {"DOCTOR", "RECEPTIONIST"}))
            @PathVariable Role role,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully",
                staffService.getByRole(clinicId, role, pageable)));
    }

    @Operation(summary = "Filter staff by active status")
    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> getByStatus(
            @PathVariable String clinicId,
            @Parameter(description = "true = active accounts, false = disabled accounts") @RequestParam boolean active,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully",
                staffService.getByStatus(clinicId, active, pageable)));
    }

    @Operation(
        summary = "Search staff by name or email",
        description = "Case-insensitive partial match on firstName, lastName, or email. " +
                      "Searches are applied in sequence (firstName → lastName → email) and the first non-empty result is returned."
    )
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> search(
            @PathVariable String clinicId,
            @Parameter(description = "Search term", example = "priya") @RequestParam String query,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully",
                staffService.search(clinicId, query, pageable)));
    }

    // ──────────────────────── Update ────────────────────────

    @Operation(
        summary = "Update staff member",
        description = "Updates name, mobile, and role. Email and clinicId are immutable."
    )
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Staff updated"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Staff not found"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid role")
    })
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffResponse>> update(
            @PathVariable String clinicId,
            @PathVariable String id,
            @Valid @RequestBody StaffUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Staff updated successfully",
                staffService.update(clinicId, id, request)));
    }

    // ──────────────────────── Enable / Disable ────────────────────────

    @Operation(summary = "Enable a disabled staff account")
    @PatchMapping("/{id}/enable")
    public ResponseEntity<ApiResponse<StaffResponse>> enable(
            @PathVariable String clinicId,
            @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Staff account enabled",
                staffService.enable(clinicId, id)));
    }

    @Operation(summary = "Disable an active staff account", description = "Disabling a staff account prevents them from logging in.")
    @PatchMapping("/{id}/disable")
    public ResponseEntity<ApiResponse<StaffResponse>> disable(
            @PathVariable String clinicId,
            @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Staff account disabled",
                staffService.disable(clinicId, id)));
    }

    // ──────────────────────── Delete ────────────────────────

    @Operation(summary = "Soft-delete a staff member", description = "Marks the account as deleted and deactivates it. Data is preserved in the database.")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable String clinicId,
            @PathVariable String id) {
        staffService.delete(clinicId, id);
        return ResponseEntity.ok(ApiResponse.ok("Staff member deleted successfully"));
    }
}
