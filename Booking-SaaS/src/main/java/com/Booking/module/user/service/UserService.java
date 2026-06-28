package com.Booking.module.user.service;

import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.user.dto.UserRequest;
import com.Booking.module.user.dto.UserResponse;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.mapper.UserMapper;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic for User CRUD with multi-tenancy enforcement.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    // ──────────────────────── Create ────────────────────────

    @Transactional
    public UserResponse create(UserRequest request) {
        validateUniqueEmail(request.getEmail(), request.getClinicId());
        validateTenantForRole(request.getRole(), request.getClinicId());

        User user = userMapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        User saved = userRepository.save(user);
        log.info("Created user: id={}, email={}, role={}, clinicId={}",
                saved.getId(), saved.getEmail(), saved.getRole(), saved.getClinicId());
        return userMapper.toResponse(saved);
    }

    // ──────────────────────── Read ────────────────────────

    public UserResponse getById(String id) {
        User user = findByIdOrThrow(id);
        return userMapper.toResponse(user);
    }

    public UserResponse getByIdAndClinic(String id, String clinicId) {
        User user = userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .filter(u -> clinicId == null || clinicId.equals(u.getClinicId()))
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return userMapper.toResponse(user);
    }

    public Page<UserResponse> getByClinic(String clinicId, Pageable pageable) {
        return userRepository.findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(userMapper::toResponse);
    }

    public Page<UserResponse> getByClinicAndRole(String clinicId, Role role, Pageable pageable) {
        return userRepository.findByClinicIdAndRoleAndDeletedFalse(clinicId, role, pageable)
                .map(userMapper::toResponse);
    }

    public Page<UserResponse> searchByName(String clinicId, String name, Pageable pageable) {
        return userRepository
                .findByClinicIdAndFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseAndDeletedFalse(
                        clinicId, name, name, pageable)
                .map(userMapper::toResponse);
    }

    public Page<UserResponse> searchByEmail(String clinicId, String email, Pageable pageable) {
        return userRepository.findByClinicIdAndEmailContainingIgnoreCaseAndDeletedFalse(clinicId, email, pageable)
                .map(userMapper::toResponse);
    }

    // ──────────────────────── Update ────────────────────────

    @Transactional
    public UserResponse update(String id, UserRequest request) {
        User user = findByIdOrThrow(id);

        if (!user.getEmail().equalsIgnoreCase(request.getEmail())) {
            validateUniqueEmail(request.getEmail(), request.getClinicId());
        }

        userMapper.updateEntity(user, request);

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        User updated = userRepository.save(user);
        log.info("Updated user: id={}, email={}", updated.getId(), updated.getEmail());
        return userMapper.toResponse(updated);
    }

    // ──────────────────────── Delete (soft) ────────────────────────

    @Transactional
    public void softDelete(String id) {
        User user = findByIdOrThrow(id);
        user.setDeleted(true);
        user.setDeletedAt(java.time.LocalDateTime.now());
        userRepository.save(user);
        log.info("Soft-deleted user: id={}, email={}", user.getId(), user.getEmail());
    }

    // ──────────────────────── Activate / Deactivate ────────────────────────

    @Transactional
    public void toggleActive(String id, boolean active) {
        User user = findByIdOrThrow(id);
        user.setActive(active);
        userRepository.save(user);
        log.info("User active={} for id={}", active, id);
    }

    // ──────────────────────── Internal Helpers ────────────────────────

    public User findByEmailOrThrow(String email) {
        return userRepository.findByEmailAndDeletedFalse(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
    }

    private User findByIdOrThrow(String id) {
        return userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    private void validateUniqueEmail(String email, String clinicId) {
        boolean exists = clinicId != null
                ? userRepository.existsByEmailAndClinicIdAndDeletedFalse(email, clinicId)
                : userRepository.existsByEmailAndDeletedFalse(email);

        if (exists) {
            throw new DuplicateResourceException("User", "email", email);
        }
    }

    private void validateTenantForRole(Role role, String clinicId) {
        if (role == Role.SUPER_ADMIN) {
            // SUPER_ADMIN is platform-wide, clinicId should be null
            return;
        }
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("clinicId is required for role: " + role.name());
        }
    }
}