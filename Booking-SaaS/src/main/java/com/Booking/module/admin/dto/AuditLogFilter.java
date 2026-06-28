package com.Booking.module.admin.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Filter parameters for querying audit logs.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Filter parameters for audit log queries")
public class AuditLogFilter {

    @Schema(description = "Filter by clinic ID")
    private String clinicId;

    @Schema(description = "Filter by action type (e.g. CLINIC_CREATED, USER_CREATED)")
    private String actionType;

    @Schema(description = "Filter by entity type (e.g. CLINIC, USER, SUBSCRIPTION)")
    private String entityType;

    @Schema(description = "Filter by user role (e.g. SUPER_ADMIN, CLINIC_ADMIN)")
    private String userRole;

    @Schema(description = "Start date for date range filter (inclusive)")
    private LocalDateTime dateFrom;

    @Schema(description = "End date for date range filter (inclusive)")
    private LocalDateTime dateTo;

    @Schema(description = "Free-text search across clinic name, user name, description, entity ID")
    private String search;
}
