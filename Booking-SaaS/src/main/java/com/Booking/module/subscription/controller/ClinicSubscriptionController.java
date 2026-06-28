package com.Booking.module.subscription.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.subscription.dto.AssignPlanRequest;
import com.Booking.module.subscription.dto.ExtendTrialRequest;
import com.Booking.module.subscription.service.ClinicSubscriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * REST API for managing clinic subscriptions.
 *
 * All endpoints require SUPER_ADMIN (enforced by SecurityConfig /admin/** rule).
 *
 * POST  /admin/clinics/{clinicId}/subscription/assign        - Assign a plan
 * PATCH /admin/clinics/{clinicId}/subscription/extend-trial  - Extend trial period
 * PATCH /admin/clinics/{clinicId}/subscription/cancel        - Cancel subscription
 */
@RestController
@RequestMapping("/admin/clinics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Clinic Subscriptions", description = "SUPER_ADMIN — Manage clinic subscription assignments")
public class ClinicSubscriptionController {

    private final ClinicSubscriptionService service;

    @Operation(summary = "Assign a subscription plan to a clinic")
    @PostMapping("/{clinicId}/subscription/assign")
    public ResponseEntity<ApiResponse<ClinicResponse>> assignPlan(
            @PathVariable String clinicId,
            @Valid @RequestBody AssignPlanRequest request) {
        ClinicResponse response = service.assignPlan(clinicId, request.getPlanId());
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan assigned", response));
    }

    @Operation(summary = "Extend a clinic trial period")
    @PatchMapping("/{clinicId}/subscription/extend-trial")
    public ResponseEntity<ApiResponse<ClinicResponse>> extendTrial(
            @PathVariable String clinicId,
            @Valid @RequestBody ExtendTrialRequest request) {
        ClinicResponse response = service.extendTrial(clinicId, request.getDays());
        return ResponseEntity.ok(ApiResponse.ok("Trial period extended", response));
    }

    @Operation(summary = "Cancel a clinic subscription (resets to FREE)")
    @PatchMapping("/{clinicId}/subscription/cancel")
    public ResponseEntity<ApiResponse<ClinicResponse>> cancelSubscription(
            @PathVariable String clinicId) {
        ClinicResponse response = service.cancelSubscription(clinicId);
        return ResponseEntity.ok(ApiResponse.ok("Subscription cancelled", response));
    }
}
