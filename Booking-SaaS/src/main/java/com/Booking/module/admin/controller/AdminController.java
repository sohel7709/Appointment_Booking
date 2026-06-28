package com.Booking.module.admin.controller;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.common.enums.Role;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.admin.dto.AdminDashboardResponse;
import com.Booking.module.admin.dto.AdminUserRequest;
import com.Booking.module.admin.dto.AuditLogFilter;
import com.Booking.module.admin.dto.AuditLogResponse;
import com.Booking.module.admin.dto.ClinicOnboardingRequest;
import com.Booking.module.admin.service.AdminDashboardService;
import com.Booking.module.admin.service.AdminOnboardingService;
import com.Booking.module.admin.service.AdminSystemHealthService;
import com.Booking.module.admin.service.AdminUserService;
import com.Booking.module.admin.service.AuditLogService;
import com.Booking.module.user.dto.StaffResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@Tag(name = "Platform Admin", description = "Platform-level administration (SUPER_ADMIN only)")
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminController {

    private final AdminDashboardService dashboardService;
    private final AdminUserService adminUserService;
    private final AdminOnboardingService onboardingService;
    private final AuditLogService auditLogService;
    private final AdminSystemHealthService healthService;

    // ──────────────────────── Dashboard ────────────────────────

    @GetMapping("/dashboard")
    @Operation(summary = "Get Super Admin dashboard metrics")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard metrics retrieved", dashboardService.getDashboardMetrics()));
    }

    // ──────────────────────── Clinic Management ────────────────────────

    @PostMapping("/clinics/onboard")
    @Operation(summary = "Onboard a new clinic with its admin")
    public ResponseEntity<ApiResponse<Map<String, Object>>> onboardClinic(@Valid @RequestBody ClinicOnboardingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Clinic onboarded successfully", onboardingService.onboardClinic(request)));
    }

    // ──────────────────────── Clinic Admin Management ────────────────────────

    @PostMapping("/users")
    @Operation(summary = "Create a new Clinic Admin")
    public ResponseEntity<ApiResponse<StaffResponse>> createClinicAdmin(@Valid @RequestBody AdminUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Clinic admin created", adminUserService.createClinicAdmin(request)));
    }

    @GetMapping("/users")
    @Operation(summary = "List all users with filters")
    public ResponseEntity<ApiResponse<PaginatedResponse<StaffResponse>>> getUsers(
            @RequestParam(required = false) String clinicId,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) String search,
            @PageableDefault Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Users retrieved", adminUserService.getUsers(clinicId, role, search, pageable)));
    }

    @PatchMapping("/users/{id}/disable")
    @Operation(summary = "Disable a user account")
    public ResponseEntity<ApiResponse<StaffResponse>> disableUser(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("User disabled", adminUserService.disableUser(id)));
    }

    @PatchMapping("/users/{id}/activate")
    @Operation(summary = "Activate a user account")
    public ResponseEntity<ApiResponse<StaffResponse>> activateUser(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("User activated", adminUserService.activateUser(id)));
    }

    @PostMapping("/users/{id}/reset-password")
    @Operation(summary = "Reset user password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@PathVariable String id, @RequestBody Map<String, String> body) {
        String newPassword = body.get("newPassword");
        if (newPassword == null || newPassword.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("newPassword is required"));
        }
        adminUserService.resetPassword(id, newPassword);
        return ResponseEntity.ok(ApiResponse.ok("Password reset successful"));
    }

    // ──────────────────────── Audit Logs ────────────────────────

    @GetMapping("/audit-logs")
    @Operation(summary = "Get platform audit logs with filters, search, and pagination")
    public ResponseEntity<ApiResponse<PaginatedResponse<AuditLogResponse>>> getAuditLogs(
            AuditLogFilter filter,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Audit logs retrieved", auditLogService.getAuditLogs(filter, pageable)));
    }

    @GetMapping("/audit-logs/{id}")
    @Operation(summary = "Get a single audit log entry by ID")
    public ResponseEntity<ApiResponse<AuditLogResponse>> getAuditLogById(@PathVariable String id) {
        return auditLogService.getAuditLogById(id)
                .map(response -> ResponseEntity.ok(ApiResponse.ok("Audit log retrieved", response)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ──────────────────────── System Health ────────────────────────

    @GetMapping("/system-health")
    @Operation(summary = "Get platform system health status")
    public ResponseEntity<ApiResponse<Map<String, String>>> getSystemHealth() {
        return ResponseEntity.ok(ApiResponse.ok("System health retrieved", healthService.getSystemHealth()));
    }

    // Legacy/Stub cleanup (if needed, otherwise they are redundant with new endpoints)
    @GetMapping("/metrics")
    @Operation(summary = "Get platform metrics (Legacy)")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getMetrics() {
        return getDashboard();
    }
}
