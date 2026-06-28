package com.Booking.module.user.service;

import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.user.dto.StaffCreateRequest;
import com.Booking.module.user.dto.StaffResponse;
import com.Booking.module.user.dto.StaffUpdateRequest;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Business logic for Staff management (DOCTOR and RECEPTIONIST roles).
 * <p>
 * Multi-tenant: every operation is scoped to a clinicId.
 * The clinicId is always validated server-side — never trusted from the request body alone.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StaffService {

    /** The two roles that constitute "staff" in this system. */
    static final Set<Role> STAFF_ROLES = Set.of(Role.DOCTOR, Role.RECEPTIONIST);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // ──────────────────────── Create ────────────────────────

    @Transactional
    public StaffResponse create(String clinicId, StaffCreateRequest request) {
        assertStaffRole(request.getRole());

        // Email must be unique within the clinic
        if (userRepository.existsByEmailAndClinicIdAndDeletedFalse(request.getEmail(), clinicId)) {
            throw new DuplicateResourceException("Staff", "email", request.getEmail());
        }

        User staff = User.builder()
                .clinicId(clinicId)
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getMobile())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .active(true)
                .build();

        User saved = userRepository.save(staff);
        log.info("Staff created: id={}, email={}, role={}, clinicId={}",
                saved.getId(), saved.getEmail(), saved.getRole(), clinicId);
        return toResponse(saved);
    }

    // ──────────────────────── Read ────────────────────────

    public StaffResponse getById(String clinicId, String staffId) {
        User staff = findStaffInClinicOrThrow(clinicId, staffId);
        return toResponse(staff);
    }

    /** All staff (DOCTOR + RECEPTIONIST) for a clinic — paginated. */
    public Page<StaffResponse> getAll(String clinicId, Pageable pageable) {
        return userRepository
                .findByClinicIdAndRoleInAndDeletedFalse(clinicId, STAFF_ROLES, pageable)
                .map(this::toResponse);
    }

    /** Filter staff by active/inactive status. */
    public Page<StaffResponse> getByStatus(String clinicId, boolean active, Pageable pageable) {
        return userRepository
                .findByClinicIdAndRoleInAndActiveAndDeletedFalse(clinicId, STAFF_ROLES, active, pageable)
                .map(this::toResponse);
    }

    /** Filter staff by role (DOCTOR or RECEPTIONIST). */
    public Page<StaffResponse> getByRole(String clinicId, Role role, Pageable pageable) {
        assertStaffRole(role);
        return userRepository
                .findByClinicIdAndRoleAndDeletedFalse(clinicId, role, pageable)
                .map(this::toResponse);
    }

    /**
     * Search staff by name (first or last) or email within a clinic.
     * The query term is matched case-insensitively against both first name and last name,
     * and the results are merged.
     */
    public Page<StaffResponse> search(String clinicId, String query, Pageable pageable) {
        // Search by first name — includes all staff roles
        Page<User> byFirstName = userRepository
                .findByClinicIdAndRoleInAndFirstNameContainingIgnoreCaseAndDeletedFalse(
                        clinicId, STAFF_ROLES, query, pageable);

        if (byFirstName.hasContent()) {
            return byFirstName.map(this::toResponse);
        }

        // Fall back to last name search
        Page<User> byLastName = userRepository
                .findByClinicIdAndRoleInAndLastNameContainingIgnoreCaseAndDeletedFalse(
                        clinicId, STAFF_ROLES, query, pageable);

        if (byLastName.hasContent()) {
            return byLastName.map(this::toResponse);
        }

        // Fall back to email search
        return userRepository
                .findByClinicIdAndRoleInAndEmailContainingIgnoreCaseAndDeletedFalse(
                        clinicId, STAFF_ROLES, query, pageable)
                .map(this::toResponse);
    }

    // ──────────────────────── Update ────────────────────────

    @Transactional
    public StaffResponse update(String clinicId, String staffId, StaffUpdateRequest request) {
        assertStaffRole(request.getRole());

        User staff = findStaffInClinicOrThrow(clinicId, staffId);

        staff.setFirstName(request.getFirstName());
        staff.setLastName(request.getLastName());
        staff.setPhone(request.getMobile());
        staff.setRole(request.getRole());

        User updated = userRepository.save(staff);
        log.info("Staff updated: id={}, clinicId={}", updated.getId(), clinicId);
        return toResponse(updated);
    }

    // ──────────────────────── Enable / Disable ────────────────────────

    @Transactional
    public StaffResponse enable(String clinicId, String staffId) {
        User staff = findStaffInClinicOrThrow(clinicId, staffId);
        if (staff.isActive()) {
            throw new BadRequestException("Staff account is already active");
        }
        staff.setActive(true);
        User updated = userRepository.save(staff);
        log.info("Staff enabled: id={}, clinicId={}", staffId, clinicId);
        return toResponse(updated);
    }

    @Transactional
    public StaffResponse disable(String clinicId, String staffId) {
        User staff = findStaffInClinicOrThrow(clinicId, staffId);
        if (!staff.isActive()) {
            throw new BadRequestException("Staff account is already inactive");
        }
        staff.setActive(false);
        User updated = userRepository.save(staff);
        log.info("Staff disabled: id={}, clinicId={}", staffId, clinicId);
        return toResponse(updated);
    }

    // ──────────────────────── Soft Delete ────────────────────────

    @Transactional
    public void delete(String clinicId, String staffId) {
        User staff = findStaffInClinicOrThrow(clinicId, staffId);
        staff.setDeleted(true);
        staff.setDeletedAt(LocalDateTime.now());
        staff.setActive(false);
        userRepository.save(staff);
        log.info("Staff soft-deleted: id={}, clinicId={}", staffId, clinicId);
    }

    // ──────────────────── Internal Helpers ────────────────────

    /**
     * Finds a staff user by ID, ensuring they belong to the given clinic
     * and have a valid staff role (DOCTOR or RECEPTIONIST).
     */
    private User findStaffInClinicOrThrow(String clinicId, String staffId) {
        return userRepository.findById(staffId)
                .filter(u -> !u.isDeleted())
                .filter(u -> clinicId.equals(u.getClinicId()))
                .filter(u -> STAFF_ROLES.contains(u.getRole()))
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", staffId));
    }

    private void assertStaffRole(Role role) {
        if (!STAFF_ROLES.contains(role)) {
            throw new BadRequestException("Role must be DOCTOR or RECEPTIONIST, got: " + role);
        }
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
