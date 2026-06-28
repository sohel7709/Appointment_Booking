package com.Booking.module.auth.service;

import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.UnauthorizedException;
import com.Booking.security.SecurityUtils;
import com.Booking.module.auth.dto.AuthResponse;
import com.Booking.module.auth.dto.ChangePasswordRequest;
import com.Booking.module.auth.dto.LoginRequest;
import com.Booking.module.auth.dto.RefreshTokenRequest;
import com.Booking.module.auth.dto.RegisterRequest;
import com.Booking.module.user.dto.UserRequest;
import com.Booking.module.user.dto.UserResponse;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.common.security.IntrusionDetectionService;
import com.Booking.module.user.service.UserService;
import com.Booking.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Authentication service — login, register, token refresh, logout, change password.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final IntrusionDetectionService intrusionDetection;

    @Value("${app.jwt.expiration-ms}")
    private long accessExpirationMs;

    // ──────────────────────── Login ────────────────────────

    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        } catch (BadCredentialsException e) {
            log.warn("Login failed for email: {}", request.getEmail());
            intrusionDetection.recordLoginFailure("unknown", request.getEmail());
            throw e;
        }

        User user = userService.findByEmailOrThrow(request.getEmail());

        if (!user.isActive()) {
            throw new UnauthorizedException("Account is deactivated. Contact your clinic administrator.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        String accessToken = jwtService.generateAccessToken(
                user.getId(), user.getEmail(), user.getRole().name(), user.getClinicId(), user.getTokenVersion());
        String refreshToken = jwtService.generateRefreshToken(user.getId(), user.getEmail(), user.getTokenVersion());

        log.info("User logged in: id={}, email={}, role={}", user.getId(), user.getEmail(), user.getRole());
        return AuthResponse.builder()
                .tokenType("Bearer")
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .expiresIn(accessExpirationMs / 1000)
                .userId(user.getId())
                .email(user.getEmail())
                .role(user.getRole().name())
                .clinicId(user.getClinicId())
                .fullName(user.getFullName())
                .build();
    }

    // ──────────────────────── Register ────────────────────────

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        validateTenantForRole(request.getRole(), request.getClinicId());
        enforceRegistrationScope(request.getRole(), request.getClinicId());

        UserRequest userRequest = UserRequest.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(request.getPassword())
                .phone(request.getPhone())
                .role(request.getRole())
                .clinicId(request.getClinicId())
                .active(true)
                .build();

        UserResponse created = userService.create(userRequest);

        String accessToken = jwtService.generateAccessToken(
                created.getId(), created.getEmail(), created.getRole().name(), created.getClinicId(), 1);
        String refreshToken = jwtService.generateRefreshToken(created.getId(), created.getEmail(), 1);

        log.info("New user registered: id={}, email={}, role={}", created.getId(), created.getEmail(), created.getRole());
        return AuthResponse.builder()
                .tokenType("Bearer")
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .expiresIn(accessExpirationMs / 1000)
                .userId(created.getId())
                .email(created.getEmail())
                .role(created.getRole().name())
                .clinicId(created.getClinicId())
                .fullName(created.getFullName())
                .build();
    }

    // ──────────────────────── Refresh Token ────────────────────────

    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String token = request.getRefreshToken();

        if (!jwtService.isTokenValid(token)) {
            throw new UnauthorizedException("Invalid or expired refresh token");
        }

        String userId = jwtService.extractUserId(token);
        Integer tokenVersion = jwtService.extractTokenVersion(token);

        if (userId == null) {
            throw new UnauthorizedException("Invalid refresh token");
        }

        User user = userRepository.findById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new UnauthorizedException("User associated with token no longer exists"));

        // Reject refresh tokens issued before the last logout or password change
        if (tokenVersion == null || tokenVersion != user.getTokenVersion()) {
            log.warn("SECURITY: Refresh token rejected — tokenVersion mismatch for user id={}", userId);
            throw new UnauthorizedException("Refresh token has been invalidated. Please log in again.");
        }

        if (!user.isActive()) {
            throw new UnauthorizedException("Account is deactivated");
        }

        String newAccessToken = jwtService.generateAccessToken(
                user.getId(), user.getEmail(), user.getRole().name(), user.getClinicId(), user.getTokenVersion());
        String newRefreshToken = jwtService.generateRefreshToken(user.getId(), user.getEmail(), user.getTokenVersion());

        log.info("Token refreshed for user: id={}, email={}", user.getId(), user.getEmail());
        return AuthResponse.builder()
                .tokenType("Bearer")
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .expiresIn(accessExpirationMs / 1000)
                .userId(user.getId())
                .email(user.getEmail())
                .role(user.getRole().name())
                .clinicId(user.getClinicId())
                .fullName(user.getFullName())
                .build();
    }

    // ──────────────────────── Logout ────────────────────────

    @Transactional
    public void logout(String userId) {
        User user = userRepository.findById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        // Incrementing tokenVersion invalidates all current access tokens
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        log.info("User logged out: id={}, email={}", user.getId(), user.getEmail());
    }

    // ──────────────────────── Change Password ────────────────────────

    @Transactional
    public void changePassword(String userId, ChangePasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match");
        }

        User user = userRepository.findById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        // Increment tokenVersion to invalidate all existing tokens after password change
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        log.info("Password changed for user: id={}, email={}", user.getId(), user.getEmail());
    }

    // ──────────────────── Internal Helpers ────────────────────

    private void validateTenantForRole(Role role, String clinicId) {
        if (role != Role.SUPER_ADMIN && (clinicId == null || clinicId.isBlank())) {
            throw new BadRequestException("clinicId is required for role: " + role.name());
        }
    }

    /**
     * Enforces that the calling user may only register users within their own scope:
     * - CLINIC_ADMIN cannot register SUPER_ADMIN accounts.
     * - CLINIC_ADMIN cannot register users for a different clinic.
     */
    private void enforceRegistrationScope(Role requestedRole, String requestedClinicId) {
        String callerRole    = SecurityUtils.getCurrentUserRole();
        String callerClinic  = SecurityUtils.getCurrentClinicId();

        if ("CLINIC_ADMIN".equals(callerRole)) {
            if (requestedRole == Role.SUPER_ADMIN) {
                throw new UnauthorizedException("CLINIC_ADMIN cannot create SUPER_ADMIN accounts");
            }
            if (requestedClinicId == null || !requestedClinicId.equals(callerClinic)) {
                throw new UnauthorizedException(
                        "CLINIC_ADMIN can only register users within their own clinic");
            }
        }
    }
}
