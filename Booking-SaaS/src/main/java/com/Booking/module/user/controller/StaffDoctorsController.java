package com.Booking.module.user.controller;

import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.user.dto.StaffResponse;
import com.Booking.module.user.dto.StaffUpdateRequest;
import com.Booking.module.user.dto.UserRequest;
import com.Booking.module.user.dto.UserResponse;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.module.user.service.UserService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Context-aware endpoints for fetching doctors and staff members.
 * clinicId is auto-resolved from JWT, or can be passed as query param.
 */
@RestController
@RequiredArgsConstructor
@Tag(name = "Doctors & Staff", description = "List doctors/staff for a clinic — clinicId from JWT or query param")
@SecurityRequirement(name = "BearerAuth")
public class StaffDoctorsController {

    private final UserRepository userRepository;
    private final UserService userService;

    // ─────────────────────────────────────────────────────────────────────────
    // POST /staff — Create staff member
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/staff")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Create a new staff member")
    public ResponseEntity<ApiResponse<UserResponse>> createStaff(@Valid @RequestBody UserRequest request) {
        UserResponse response = userService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Staff created successfully", response));
    }

    @PatchMapping("/staff/{id}/toggle-active")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Toggle staff active status")
    public ResponseEntity<ApiResponse<Void>> toggleStaffActive(@PathVariable String id,
                                                                 @RequestParam boolean active) {
        userService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok("Staff status updated successfully"));
    }

    @GetMapping("/staff/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Get staff member by ID")
    public ResponseEntity<ApiResponse<UserResponse>> getStaffById(@PathVariable String id) {
        UserResponse response = userService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved successfully", response));
    }

    @PutMapping("/staff/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Update a staff member (accepts partial fields)")
    public ResponseEntity<ApiResponse<UserResponse>> updateStaff(@PathVariable String id,
                                                                    @RequestBody java.util.Map<String, Object> updates) {
        User user = userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        if (updates.containsKey("firstName")) {
            user.setFirstName(updates.get("firstName").toString());
        }
        if (updates.containsKey("lastName")) {
            user.setLastName(updates.get("lastName").toString());
        }
        if (updates.containsKey("phone") || updates.containsKey("mobile")) {
            Object phone = updates.containsKey("phone") ? updates.get("phone") : updates.get("mobile");
            if (phone != null) user.setPhone(phone.toString());
        }
        if (updates.containsKey("role")) {
            String roleStr = updates.get("role").toString();
            try {
                Role role = Role.valueOf(roleStr);
                if (role != Role.DOCTOR && role != Role.RECEPTIONIST) {
                    throw new BadRequestException("Role must be DOCTOR or RECEPTIONIST");
                }
                user.setRole(role);
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid role: " + roleStr);
            }
        }
        if (updates.containsKey("active")) {
            user.setActive(Boolean.parseBoolean(updates.get("active").toString()));
        }
        User updated = userRepository.save(user);
        UserResponse response = UserResponse.builder()
                .id(updated.getId())
                .firstName(updated.getFirstName())
                .lastName(updated.getLastName())
                .fullName(updated.getFullName())
                .email(updated.getEmail())
                .phone(updated.getPhone())
                .role(updated.getRole())
                .clinicId(updated.getClinicId())
                .active(updated.isActive())
                .createdAt(updated.getCreatedAt())
                .updatedAt(updated.getUpdatedAt())
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Staff updated successfully", response));
    }

    @PatchMapping("/staff/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Partially update staff (e.g., toggle active)")
    public ResponseEntity<ApiResponse<UserResponse>> patchStaff(@PathVariable String id,
                                                                  @RequestBody java.util.Map<String, Object> updates) {
        if (updates.containsKey("active")) {
            boolean active = Boolean.parseBoolean(updates.get("active").toString());
            userService.toggleActive(id, active);
        }
        UserResponse response = userService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok("Staff updated successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /doctors
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/doctors")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List doctors for a clinic")
    public ResponseEntity<ApiResponse<List<StaffResponse>>> getDoctors(
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        List<User> doctors = userRepository
                .findByClinicIdAndRoleAndActiveTrueAndDeletedFalse(resolvedClinicId, Role.DOCTOR);
        List<StaffResponse> response = doctors.stream()
                .map(this::toStaffResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok("Doctors retrieved", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /staff
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/staff")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List staff for a clinic (paginated)")
    public ResponseEntity<ApiResponse<Page<com.Booking.module.user.dto.StaffResponse>>> getStaff(
            @RequestParam(required = false) String clinicId,
            @PageableDefault(size = 20) Pageable pageable) {
        String resolvedClinicId = resolveClinicId(clinicId);
        Page<User> staffPage = userRepository
                .findByClinicIdAndRoleInAndActiveAndDeletedFalse(resolvedClinicId,
                        List.of(Role.DOCTOR, Role.RECEPTIONIST),
                        true, pageable);
        var response = staffPage.map(this::toStaffResponse);
        return ResponseEntity.ok(ApiResponse.ok("Staff retrieved", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private String resolveClinicId(String queryParamClinicId) {
        if (queryParamClinicId != null && !queryParamClinicId.isBlank()) {
            return queryParamClinicId;
        }
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("clinicId is required — pass as query param or ensure JWT contains clinicId");
        }
        return clinicId;
    }

    private StaffResponse toStaffResponse(User user) {
        return StaffResponse.builder()
                .id(user.getId())
                .clinicId(user.getClinicId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .mobile(user.getPhone())
                .role(user.getRole())
                .active(user.isActive())
                .build();
    }
}