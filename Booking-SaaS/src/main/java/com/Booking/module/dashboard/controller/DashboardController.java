package com.Booking.module.dashboard.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.dashboard.dto.DashboardMetricsResponse;
import com.Booking.module.dashboard.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Clinic dashboard metrics APIs")
@SecurityRequirement(name = "BearerAuth")
public class DashboardController {

    private final DashboardService dashboardService;

    @Operation(summary = "Get clinic dashboard metrics")
    @GetMapping("/clinic/{clinicId}/metrics")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<DashboardMetricsResponse>> getClinicMetrics(@PathVariable String clinicId) {
        DashboardMetricsResponse response = dashboardService.getClinicMetrics(clinicId);
        return ResponseEntity.ok(ApiResponse.ok("Dashboard metrics retrieved successfully", response));
    }
}
