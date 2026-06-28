package com.Booking.module.dashboard.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.dto.ClinicDashboardResponse;
import com.Booking.module.clinic.service.ClinicDashboardService;
import com.Booking.module.dashboard.dto.DashboardMetricsResponse;
import com.Booking.module.dashboard.service.DashboardService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard (Context)", description = "Dashboard APIs — clinicId auto-resolved from JWT")
@SecurityRequirement(name = "BearerAuth")
public class DashboardContextController {

    private final DashboardService dashboardService;
    private final ClinicDashboardService clinicDashboardService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get clinic dashboard metrics (clinicId from JWT)")
    public ResponseEntity<ApiResponse<DashboardMetricsResponse>> getMetrics() {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.ok("Dashboard metrics retrieved successfully",
                dashboardService.getClinicMetrics(clinicId)));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get clinic dashboard stats (clinicId from JWT)")
    public ResponseEntity<ApiResponse<ClinicDashboardResponse>> getStats() {
        String clinicId = resolveClinicId();
        ClinicDashboardResponse full = clinicDashboardService.getDashboardMetrics(clinicId);
        // Return stats-only subset (no lists)
        ClinicDashboardResponse stats = ClinicDashboardResponse.builder()
                .todayAppointments(full.getTodayAppointments())
                .pendingAppointments(full.getPendingAppointments())
                .completedAppointments(full.getCompletedAppointments())
                .cancelledAppointments(full.getCancelledAppointments())
                .totalPatients(full.getTotalPatients())
                .totalDoctors(full.getTotalDoctors())
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Dashboard stats retrieved", stats));
    }

    @GetMapping("/upcoming-appointments")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get upcoming appointments (clinicId from JWT)")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getUpcomingAppointments() {
        String clinicId = resolveClinicId();
        ClinicDashboardResponse full = clinicDashboardService.getDashboardMetrics(clinicId);
        return ResponseEntity.ok(ApiResponse.ok("Upcoming appointments retrieved",
                full.getUpcomingSchedule()));
    }

    @GetMapping("/activity")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get recent activity feed (clinicId from JWT)")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getActivity() {
        String clinicId = resolveClinicId();
        ClinicDashboardResponse full = clinicDashboardService.getDashboardMetrics(clinicId);
        return ResponseEntity.ok(ApiResponse.ok("Activity feed retrieved",
                full.getRecentAppointments()));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}
