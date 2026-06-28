package com.Booking.module.subscription.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.subscription.dto.SubscriptionPlanRequest;
import com.Booking.module.subscription.dto.SubscriptionPlanResponse;
import com.Booking.module.subscription.service.SubscriptionPlanService;
import io.swagger.v3.oas.annotations.Operation;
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
 * REST API for Subscription Plan Management.
 *
 * All endpoints require SUPER_ADMIN role (enforced by SecurityConfig /admin/** rule).
 *
 * POST   /admin/subscription-plans          - Create a plan
 * GET    /admin/subscription-plans          - List all plans (paginated)
 * GET    /admin/subscription-plans/search   - Search plans by name
 * GET    /admin/subscription-plans/{id}     - Get plan by ID
 * PUT    /admin/subscription-plans/{id}     - Update plan
 * PATCH  /admin/subscription-plans/{id}/toggle - Activate / deactivate
 * DELETE /admin/subscription-plans/{id}    - Soft-delete plan
 */
@RestController
@RequestMapping("/admin/subscription-plans")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Subscription Plans", description = "SUPER_ADMIN — Manage subscription plans for clinics")
public class SubscriptionPlanController {

    private final SubscriptionPlanService service;

    @Operation(summary = "Create a subscription plan")
    @PostMapping
    public ResponseEntity<ApiResponse<SubscriptionPlanResponse>> create(
            @Valid @RequestBody SubscriptionPlanRequest request) {
        SubscriptionPlanResponse response = service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Subscription plan created", response));
    }

    @Operation(summary = "List all subscription plans (paginated)")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<SubscriptionPlanResponse>>> getAll(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription plans retrieved", service.getAll(pageable)));
    }

    @Operation(summary = "Search subscription plans by name")
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Page<SubscriptionPlanResponse>>> search(
            @RequestParam String name,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription plans retrieved", service.search(name, pageable)));
    }

    @Operation(summary = "Get subscription plan by ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SubscriptionPlanResponse>> getById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan retrieved", service.getById(id)));
    }

    @Operation(summary = "Update a subscription plan")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SubscriptionPlanResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody SubscriptionPlanRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan updated", service.update(id, request)));
    }

    @Operation(summary = "Toggle plan active/inactive status")
    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ApiResponse<SubscriptionPlanResponse>> toggle(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan status toggled", service.toggle(id)));
    }

    @Operation(summary = "Soft-delete a subscription plan")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan deleted"));
    }
}
