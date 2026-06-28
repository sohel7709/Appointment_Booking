package com.Booking.module.user.dto;

import com.Booking.common.enums.Role;
import com.Booking.common.validation.StaffRole;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for updating an existing staff member.
 * Email and clinicId are immutable after creation.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for updating a staff member")
public class StaffUpdateRequest {

    @Schema(description = "First name", example = "Priya")
    @NotBlank(message = "First name is required")
    @Size(max = 50, message = "First name must not exceed 50 characters")
    private String firstName;

    @Schema(description = "Last name", example = "Sharma")
    @NotBlank(message = "Last name is required")
    @Size(max = 50, message = "Last name must not exceed 50 characters")
    private String lastName;

    @Schema(description = "Mobile number", example = "+91-9876543210")
    @NotBlank(message = "Mobile number is required")
    @Size(max = 20, message = "Mobile number must not exceed 20 characters")
    private String mobile;

    @Schema(description = "Staff role — must be DOCTOR or RECEPTIONIST")
    @NotNull(message = "Role is required")
    @StaffRole
    private Role role;
}
