package com.Booking.module.user.controller;

import com.Booking.common.enums.Role;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.user.dto.UserRequest;
import com.Booking.module.user.dto.UserResponse;
import com.Booking.module.user.service.UserService;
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

/**
 * REST controller for User management.
 * Clinic-scoped — only SUPER_ADMIN and CLINIC_ADMIN can access.
 */
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User management APIs")
@SecurityRequirement(name = "BearerAuth")
public class UserController {

    private final UserService userService;

    @Operation(summary = "Create a new user")
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody UserRequest request) {
        UserResponse response = userService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("User created successfully", response));
    }

    @Operation(summary = "Get user by ID")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> getById(@PathVariable String id) {
        UserResponse response = userService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok("User retrieved successfully", response));
    }

    @Operation(summary = "List users by clinic (paginated)")
    @GetMapping("/clinic/{clinicId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<Page<UserResponse>>> getByClinic(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<UserResponse> response = userService.getByClinic(clinicId, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Users retrieved successfully", response));
    }

    @Operation(summary = "List users by clinic and role (paginated)")
    @GetMapping("/clinic/{clinicId}/role/{role}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<Page<UserResponse>>> getByClinicAndRole(
            @PathVariable String clinicId,
            @PathVariable Role role,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<UserResponse> response = userService.getByClinicAndRole(clinicId, role, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Users retrieved successfully", response));
    }

    @Operation(summary = "Search users by name")
    @GetMapping("/clinic/{clinicId}/search")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<Page<UserResponse>>> searchByName(
            @PathVariable String clinicId,
            @RequestParam String query,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<UserResponse> response = userService.searchByName(clinicId, query, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Users retrieved successfully", response));
    }

    @Operation(summary = "Update a user")
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody UserRequest request) {
        UserResponse response = userService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("User updated successfully", response));
    }

    @Operation(summary = "Activate or deactivate a user")
    @PatchMapping("/{id}/toggle-active")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> toggleActive(
            @PathVariable String id,
            @RequestParam boolean active) {
        userService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok("User status updated successfully"));
    }

    @Operation(summary = "Soft-delete a user")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> softDelete(@PathVariable String id) {
        userService.softDelete(id);
        return ResponseEntity.ok(ApiResponse.ok("User deleted successfully"));
    }
}