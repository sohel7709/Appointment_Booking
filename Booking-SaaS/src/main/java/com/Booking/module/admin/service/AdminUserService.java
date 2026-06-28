package com.Booking.module.admin.service;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.common.enums.Role;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.admin.dto.AdminUserRequest;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.admin.service.AuditLogService;
import com.Booking.security.SecurityUtils;
import com.Booking.module.user.dto.StaffResponse;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminUserService {

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    @Transactional
    public StaffResponse createClinicAdmin(AdminUserRequest request) {
        if (userRepository.existsByEmailAndDeletedFalse(request.getEmail())) {
            throw new DuplicateResourceException("User", "email", request.getEmail());
        }

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.CLINIC_ADMIN)
                .clinicId(request.getClinicId())
                .active(true)
                .build();

        User saved = userRepository.save(user);
        log.info("Clinic admin created: id={}, email={}, clinicId={}", saved.getId(), saved.getEmail(), saved.getClinicId());
        return toResponse(saved);
    }

    @Transactional
    public PaginatedResponse<StaffResponse> getUsers(String clinicId, Role role, String search, Pageable pageable) {
        if (clinicId != null && !clinicRepository.existsById(clinicId)) {
            throw new ResourceNotFoundException("Clinic", "id", clinicId);
        }

        Page<User> userPage;
        if (clinicId != null) {
            if (role != null) {
                userPage = userRepository.findByClinicIdAndRoleAndDeletedFalse(clinicId, role, pageable);
            } else if (search != null && !search.isBlank()) {
                // Combine clinicId + search (firstName OR lastName OR email)
                // Note: We might need a more specific repository method if this doesn't cover all cases.
                // Current repository has findByClinicIdAndFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseAndDeletedFalse
                userPage = userRepository.findByClinicIdAndFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseAndDeletedFalse(
                        clinicId, search, search, pageable);
            } else {
                userPage = userRepository.findByClinicIdAndDeletedFalse(clinicId, pageable);
            }
        } else {
            if (role != null) {
                userPage = userRepository.findByRoleAndDeletedFalse(role, pageable);
            } else {
                // If no clinicId and no role, list all non-deleted users (usually for SUPER_ADMIN)
                userPage = userRepository.findByDeletedFalse(pageable);
            }
        }

        return toPaginatedResponse(userPage.map(this::toResponse));
    }

    private PaginatedResponse<StaffResponse> toPaginatedResponse(Page<StaffResponse> page) {
        return PaginatedResponse.<StaffResponse>builder()
                .data(page.getContent())
                .pagination(PaginatedResponse.PaginationDetails.builder()
                        .page(page.getNumber() + 1)
                        .limit(page.getSize())
                        .total(page.getTotalElements())
                        .totalPages(page.getTotalPages())
                        .hasNextPage(page.hasNext())
                        .hasPrevPage(page.hasPrevious())
                        .build())
                .build();
    }

    @Transactional
    public StaffResponse disableUser(String id) {
        User user = findByIdOrThrow(id);
        user.setActive(false);
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public StaffResponse activateUser(String id) {
        User user = findByIdOrThrow(id);
        user.setActive(true);
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public void resetPassword(String id, String newPassword) {
        User user = findByIdOrThrow(id);
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        log.info("Password reset for user: {}", id);

        auditLogService.log("PASSWORD_RESET", "User", user.getId(), "Reset password for user: " + user.getEmail());
    }

    private User findByIdOrThrow(String id) {
        return userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    private StaffResponse toResponse(User u) {
        return StaffResponse.builder()
                .id(u.getId())
                .clinicId(u.getClinicId())
                .firstName(u.getFirstName())
                .lastName(u.getLastName())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .mobile(u.getPhone())
                .role(u.getRole())
                .active(u.isActive())
                .createdAt(u.getCreatedAt())
                .updatedAt(u.getUpdatedAt())
                .build();
    }
}
