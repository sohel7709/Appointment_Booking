package com.Booking.module.user.dto;

import com.Booking.common.enums.Role;
import com.Booking.common.validation.StaffRole;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for creating a new Staff member (DOCTOR or RECEPTIONIST).
 * clinicId is injected server-side from JWT for CLINIC_ADMIN;
 * supplied explicitly by SUPER_ADMIN.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for creating a staff member")
public class StaffCreateRequest {

    @Schema(description = "First name", example = "Priya")
    @NotBlank(message = "First name is required")
    @Size(max = 50, message = "First name must not exceed 50 characters")
    private String firstName;

    @Schema(description = "Last name", example = "Sharma")
    @NotBlank(message = "Last name is required")
    @Size(max = 50, message = "Last name must not exceed 50 characters")
    private String lastName;

    @Schema(description = "Work email address", example = "priya.sharma@sunrise.com")
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be a valid email address")
    private String email;

    @Schema(description = "Mobile number", example = "+91-9876543210")
    @NotBlank(message = "Mobile number is required")
    @Size(max = 20, message = "Mobile number must not exceed 20 characters")
    private String mobile;

    @Schema(description = "Temporary password (min 8 characters)", example = "Temp@1234")
    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    @Schema(description = "Staff role — must be DOCTOR or RECEPTIONIST")
    @NotNull(message = "Role is required")
    @StaffRole
    private Role role;

    @Schema(description = "Clinic ID (auto-populated for CLINIC_ADMIN from JWT)")
    private String clinicId;
}
