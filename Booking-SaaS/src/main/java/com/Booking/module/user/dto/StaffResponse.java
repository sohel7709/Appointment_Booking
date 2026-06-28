package com.Booking.module.user.dto;

import com.Booking.common.enums.Role;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Response DTO for Staff (DOCTOR / RECEPTIONIST) queries.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Staff member details response")
public class StaffResponse {

    @Schema(description = "Staff user ID", example = "64a1f3c8e4b0d2a1f3c8e4b0")
    private String id;

    @Schema(description = "Clinic this staff belongs to")
    private String clinicId;

    @Schema(description = "First name", example = "Priya")
    private String firstName;

    @Schema(description = "Last name", example = "Sharma")
    private String lastName;

    @Schema(description = "Full name (firstName + lastName)", example = "Priya Sharma")
    private String fullName;

    @Schema(description = "Work email", example = "priya.sharma@sunrise.com")
    private String email;

    @Schema(description = "Mobile number", example = "+91-9876543210")
    private String mobile;

    @Schema(description = "Staff role", example = "DOCTOR")
    private Role role;

    @Schema(description = "Whether the account is active", example = "true")
    private boolean active;

    @Schema(description = "Date/time the staff record was created")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Date/time the staff record was last updated")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}
