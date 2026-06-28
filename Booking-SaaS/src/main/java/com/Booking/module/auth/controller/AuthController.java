package com.Booking.module.auth.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.auth.dto.AuthResponse;
import com.Booking.module.auth.dto.ChangePasswordRequest;
import com.Booking.module.auth.dto.LoginRequest;
import com.Booking.module.auth.dto.RefreshTokenRequest;
import com.Booking.module.auth.dto.RegisterRequest;
import com.Booking.module.auth.service.AuthService;
import com.Booking.security.jwt.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication API — Login, Register, Refresh Token, Logout, Change Password.
 *
 * API Contract:
 *   POST /api/v1/auth/login            - Authenticate and get JWT tokens
 *   POST /api/v1/auth/register         - Register a new user (admin-initiated)
 *   POST /api/v1/auth/refresh          - Get a new access token via refresh token
 *   POST /api/v1/auth/logout           - Invalidate current tokens (requires auth)
 *   POST /api/v1/auth/change-password  - Change password (requires auth)
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Login, Register, Refresh Token, Logout, Change Password")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    @Operation(summary = "Login — get access token and refresh token")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @Operation(summary = "Register a new user (admin/super-admin only)")
    @PostMapping("/register")
    @SecurityRequirement(name = "BearerAuth")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("User registered successfully", response));
    }

    @Operation(summary = "Refresh access token using refresh token")
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        AuthResponse response = authService.refreshToken(request);
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed successfully", response));
    }

    @Operation(summary = "Logout — invalidates all current tokens for the authenticated user")
    @PostMapping("/logout")
    @SecurityRequirement(name = "BearerAuth")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader("Authorization") String bearerToken) {
        String userId = extractUserIdFromBearer(bearerToken);
        authService.logout(userId);
        return ResponseEntity.ok(ApiResponse.ok("Logged out successfully"));
    }

    @Operation(summary = "Change password for the authenticated user")
    @PostMapping("/change-password")
    @SecurityRequirement(name = "BearerAuth")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @RequestHeader("Authorization") String bearerToken,
            @Valid @RequestBody ChangePasswordRequest request) {
        String userId = extractUserIdFromBearer(bearerToken);
        authService.changePassword(userId, request);
        return ResponseEntity.ok(ApiResponse.ok("Password changed successfully"));
    }

    // ──────────────────── Helpers ────────────────────

    private String extractUserIdFromBearer(String bearerToken) {
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            String token = bearerToken.substring(7);
            return jwtService.extractUserId(token);
        }
        throw new IllegalArgumentException("Authorization header is missing or malformed");
    }
}
