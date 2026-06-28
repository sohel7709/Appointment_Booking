package com.Booking.module.admin.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * DTO for returning audit log entries via API.
 * Excludes any medical data.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Audit log entry returned in API responses")
public class AuditLogResponse {

    @Schema(description = "Unique identifier")
    private String id;

    @Schema(description = "Clinic ID the event belongs to", example = "clinic-1")
    private String clinicId;

    @Schema(description = "Clinic name for display/search", example = "Sunrise Dental Clinic")
    private String clinicName;

    @Schema(description = "User ID who performed the action", example = "user-123")
    private String userId;

    @Schema(description = "User name who performed the action", example = "Super Admin")
    private String userName;

    @Schema(description = "Role of the user who performed the action", example = "SUPER_ADMIN")
    private String userRole;

    @Schema(description = "Action type", example = "CLINIC_CREATED")
    private String actionType;

    @Schema(description = "Entity type", example = "CLINIC")
    private String entityType;

    @Schema(description = "ID of the affected entity", example = "clinic-abc")
    private String entityId;

    @Schema(description = "Human-readable description", example = "Clinic Smile Dental created")
    private String description;

    @Schema(description = "Requester IP address", example = "192.168.1.1")
    private String ipAddress;

    @Schema(description = "Requester user agent")
    private String userAgent;

    @Schema(description = "Additional metadata (non-medical)")
    private Map<String, Object> metadata;

    @Schema(description = "When the event occurred", example = "2026-06-20T12:00:00")
    private LocalDateTime createdAt;
}
