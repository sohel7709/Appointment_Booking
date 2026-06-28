package com.Booking.module.clinic.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.dto.ClinicDashboardResponse;
import com.Booking.module.clinic.service.ClinicDashboardService;
import com.Booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/clinic-admin")
@RequiredArgsConstructor
@Tag(name = "Clinic Admin", description = "Clinic-level administration")
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasAnyRole('CLINIC_ADMIN', 'RECEPTIONIST', 'DOCTOR')")
public class ClinicAdminController {

    private final ClinicDashboardService dashboardService;

    @GetMapping("/dashboard")
    @Operation(summary = "Get clinic dashboard metrics")
    public ResponseEntity<ApiResponse<ClinicDashboardResponse>> getDashboard() {
        String clinicId = SecurityUtils.getCurrentClinicId();
        return ResponseEntity.ok(ApiResponse.ok("Dashboard metrics retrieved", dashboardService.getDashboardMetrics(clinicId)));
    }
}
