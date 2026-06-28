package com.Booking.module.auth.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.auth.dto.ChangePasswordRequest;
import com.Booking.module.auth.service.AuthService;
import com.Booking.security.jwt.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

/**
 * Profile API — authenticated user profile operations.
 * <p>
 * Endpoints:
 *   PATCH /profile/change-password  — Change password for the authenticated user
 */
@RestController
@RequestMapping("/profile")
@RequiredArgsConstructor
@Tag(name = "Profile", description = "Authenticated user profile operations")
public class ProfileController {

    private final AuthService authService;
    private final JwtService jwtService;

    @Operation(summary = "Change password for the authenticated user")
    @PatchMapping("/change-password")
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
