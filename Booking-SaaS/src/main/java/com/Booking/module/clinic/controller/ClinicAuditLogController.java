package com.Booking.module.clinic.controller;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.admin.dto.AuditLogFilter;
import com.Booking.module.admin.dto.AuditLogResponse;
import com.Booking.module.admin.service.AuditLogService;
import com.Booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Clinic-level audit log endpoints.
 * <p>
 * Tenant isolation: Every query enforces that the authenticated user's clinicId
 * is used as the filter. A CLINIC_ADMIN can only see logs belonging to their own clinic.
 */
@RestController
@RequestMapping("/clinic-admin")
@RequiredArgsConstructor
@Tag(name = "Clinic Audit Log", description = "Clinic-level audit log access (CLINIC_ADMIN only)")
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('CLINIC_ADMIN')")
public class ClinicAuditLogController {

    private final AuditLogService auditLogService;

    // ──────────────────────── Audit Logs ────────────────────────

    @GetMapping("/audit-logs")
    @Operation(summary = "Get clinic audit logs with filters, search, and pagination (tenant-isolated)")
    public ResponseEntity<ApiResponse<PaginatedResponse<AuditLogResponse>>> getAuditLogs(
            AuditLogFilter filter,
            @PageableDefault(size = 20) Pageable pageable) {

        // ⛔ Tenant isolation: force clinicId to the authenticated user's clinic
        String clinicId = SecurityUtils.getCurrentClinicId();
        if (clinicId == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Authenticated user has no clinic association"));
        }
        filter.setClinicId(clinicId);

        return ResponseEntity.ok(ApiResponse.ok("Audit logs retrieved", auditLogService.getAuditLogs(filter, pageable)));
    }

    @GetMapping("/audit-logs/{id}")
    @Operation(summary = "Get a single audit log entry (tenant-isolated)")
    public ResponseEntity<ApiResponse<AuditLogResponse>> getAuditLogById(@PathVariable String id) {
        String clinicId = SecurityUtils.getCurrentClinicId();
        if (clinicId == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Authenticated user has no clinic association"));
        }

        return auditLogService.getAuditLogById(id)
                .filter(log -> clinicId.equals(log.getClinicId())) // ⛔ tenant isolation check
                .map(response -> ResponseEntity.ok(ApiResponse.ok("Audit log retrieved", response)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ──────────────────────── Dashboard ────────────────────────

    @GetMapping("/dashboard/recent-activities")
    @Operation(summary = "Get last 10 recent activities for the clinic dashboard")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getRecentActivities() {
        String clinicId = SecurityUtils.getCurrentClinicId();
        if (clinicId == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Authenticated user has no clinic association"));
        }

        List<AuditLogResponse> activities = auditLogService.getRecentActivities(clinicId, 10);
        return ResponseEntity.ok(ApiResponse.ok("Recent activities retrieved", activities));
    }
}
