package com.Booking.module.admin.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Platform-wide audit log for tracking important administrative actions.
 * Only SUPER_ADMIN can access these logs.
 * <p>
 * NEVER stores medical data (consultation notes, diagnosis, treatment, prescriptions).
 */
@Document(collection = "audit_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@CompoundIndex(name = "idx_createdAt_actionType", def = "{'createdAt': -1, 'actionType': 1}")
@CompoundIndex(name = "idx_createdAt_clinicId", def = "{'createdAt': -1, 'clinicId': 1}")
@CompoundIndex(name = "idx_createdAt_entityType", def = "{'createdAt': -1, 'entityType': 1}")
public class AuditLog {

    @Id
    private String id;

    /** The clinic this event belongs to (null for platform-level events). */
    @Indexed
    private String clinicId;

    /** Human-readable clinic name for search convenience. */
    private String clinicName;

    /** ID of the user who performed the action. */
    @Indexed
    private String userId;

    /** Human-readable name of the user who performed the action. */
    private String userName;

    /** Role of the user who performed the action (e.g. SUPER_ADMIN, CLINIC_ADMIN). */
    private String userRole;

    /** The type/name of action performed (e.g. CLINIC_CREATED, USER_DISABLED). */
    @Indexed
    private String actionType;

    /** The type of entity affected (e.g. CLINIC, USER, SUBSCRIPTION). */
    @Indexed
    private String entityType;

    /** The ID of the entity affected. */
    @Indexed
    private String entityId;

    /** Human-readable description of what happened. */
    private String description;

    /** IP address of the requester. */
    private String ipAddress;

    /** User-Agent header from the request. */
    private String userAgent;

    /** Flexible metadata for additional context (no medical data allowed). */
    private Map<String, Object> metadata;

    /** When the event occurred. */
    @Indexed
    private LocalDateTime createdAt;
}
