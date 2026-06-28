package com.Booking.module.admin.service;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.module.admin.dto.AuditLogFilter;
import com.Booking.module.admin.dto.AuditLogResponse;
import com.Booking.module.admin.entity.AuditLog;
import com.Booking.module.admin.repository.AuditLogRepository;
import com.Booking.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Centralized audit log service for both platform-level (SUPER_ADMIN) and
 * clinic-level (CLINIC_ADMIN, RECEPTIONIST, DOCTOR) audit logging.
 * <p>
 * All typed loggers automatically enrich the entry with:
 * <ul>
 *   <li>clinicId (from SecurityUtils / SecurityUser)</li>
 *   <li>userId</li>
 *   <li>userName</li>
 *   <li>userRole</li>
 *   <li>createdAt</li>
 * </ul>
 * <p>
 * NEVER logs medical data (consultation notes, diagnosis, treatment, prescriptions).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    // ========================================================================
    // APPOINTMENT EVENTS
    // ========================================================================

    /** Log an appointment event (APPOINTMENT_CREATED, APPOINTMENT_CONFIRMED, etc.). */
    public void logAppointmentEvent(String actionType, String clinicId, String clinicName,
                                    String appointmentId, String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("APPOINTMENT")
                .entityId(appointmentId)
                .description(description)
                .build());
    }

    // ========================================================================
    // PATIENT EVENTS
    // ========================================================================

    /** Log a patient event (PATIENT_CREATED, PATIENT_UPDATED). */
    public void logPatientEvent(String actionType, String clinicId, String clinicName,
                                String patientId, String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("PATIENT")
                .entityId(patientId)
                .description(description)
                .build());
    }

    // ========================================================================
    // CONSULTATION EVENTS  (metadata only — NO medical data)
    // ========================================================================

    /** Log a consultation event (CONSULTATION_CREATED, CONSULTATION_UPDATED). */
    public void logConsultationEvent(String actionType, String clinicId, String clinicName,
                                     String consultationId, String description,
                                     Map<String, Object> metadata) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("CONSULTATION")
                .entityId(consultationId)
                .description(description)
                .metadata(metadata)
                .build());
    }

    // ========================================================================
    // FOLLOW-UP EVENTS
    // ========================================================================

    /** Log a follow-up event (FOLLOWUP_CREATED, FOLLOWUP_BOOKED, etc.). */
    public void logFollowupEvent(String actionType, String clinicId, String clinicName,
                                 String followupId, String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("FOLLOWUP")
                .entityId(followupId)
                .description(description)
                .build());
    }

    // ========================================================================
    // STAFF EVENTS
    // ========================================================================

    /** Log a staff event (DOCTOR_CREATED, RECEPTIONIST_DISABLED, PASSWORD_RESET, etc.). */
    public void logStaffEvent(String actionType, String clinicId, String clinicName,
                              String staffUserId, String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("STAFF")
                .entityId(staffUserId)
                .description(description)
                .build());
    }

    // ========================================================================
    // AVAILABILITY EVENTS
    // ========================================================================

    /** Log an availability event (AVAILABILITY_UPDATED, LEAVE_ADDED, HOLIDAY_ADDED, etc.). */
    public void logAvailabilityEvent(String actionType, String clinicId, String clinicName,
                                     String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("AVAILABILITY")
                .description(description)
                .build());
    }

    // ========================================================================
    // NOTIFICATION EVENTS
    // ========================================================================

    /** Log a notification event (REMINDER_SENT, WHATSAPP_FAILED, EMAIL_SENT). */
    public void logNotificationEvent(String actionType, String clinicId, String clinicName,
                                     String description, Map<String, Object> metadata) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("NOTIFICATION")
                .description(description)
                .metadata(metadata)
                .build());
    }

    // ========================================================================
    // PLATFORM EVENTS (kept for backward compatibility / SUPER_ADMIN use)
    // ========================================================================

    /** Log a platform clinic event (CLINIC_CREATED, CLINIC_UPDATED, etc.). */
    public void logClinicEvent(String actionType, String clinicId, String clinicName, String description) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("CLINIC")
                .entityId(clinicId)
                .description(description)
                .build());
    }

    /** Log a platform user event (USER_CREATED, USER_DISABLED, etc.). */
    public void logUserEvent(String actionType, String targetUserId, String description) {
        save(AuditLog.builder()
                .actionType(actionType)
                .entityType("USER")
                .entityId(targetUserId)
                .description(description)
                .build());
    }

    /** Log a security event (LOGIN_SUCCESS, LOGIN_FAILED, etc.). */
    public void logSecurityEvent(String actionType, String userId, String description, Map<String, Object> metadata) {
        save(AuditLog.builder()
                .userId(userId)
                .actionType(actionType)
                .entityType("SECURITY")
                .entityId(userId)
                .description(description)
                .metadata(metadata)
                .build());
    }

    /** Log a subscription event (PLAN_ASSIGNED, TRIAL_EXTENDED, etc.). */
    public void logSubscriptionEvent(String actionType, String clinicId, String clinicName,
                                     String description, Map<String, Object> metadata) {
        save(AuditLog.builder()
                .clinicId(clinicId)
                .clinicName(clinicName)
                .actionType(actionType)
                .entityType("SUBSCRIPTION")
                .entityId(clinicId)
                .description(description)
                .metadata(metadata)
                .build());
    }

    /** Log a system event (SYSTEM_SETTING_UPDATED, WHATSAPP_PROVIDER_CONNECTED, etc.). */
    public void logSystemEvent(String actionType, String description, Map<String, Object> metadata) {
        save(AuditLog.builder()
                .actionType(actionType)
                .entityType("SYSTEM")
                .description(description)
                .metadata(metadata)
                .build());
    }

    // ========================================================================
    // Generic Logger (backward-compatible)
    // ========================================================================

    /** Simplified generic logger — auto-enriches with current user info. */
    public void log(String actionType, String entityType, String entityId, String description) {
        save(AuditLog.builder()
                .actionType(actionType)
                .entityType(entityType)
                .entityId(entityId)
                .description(description)
                .build());
    }

    // ========================================================================
    // Query Methods
    // ========================================================================

    /**
     * Retrieve audit logs scoped to a clinic (tenant isolation).
     * Clinic-level users (CLINIC_ADMIN, RECEPTIONIST, DOCTOR) can only see their own clinic's logs.
     * SUPER_ADMIN can see all logs (pass clinicId = null).
     */
    public PaginatedResponse<AuditLogResponse> getAuditLogs(AuditLogFilter filter, Pageable pageable) {
        Pageable sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<AuditLog> auditLogPage;
        boolean hasSearch = filter.getSearch() != null && !filter.getSearch().isBlank();
        boolean hasClinicId = filter.getClinicId() != null && !filter.getClinicId().isBlank();
        boolean hasActionType = filter.getActionType() != null && !filter.getActionType().isBlank();
        boolean hasDateFrom = filter.getDateFrom() != null;
        boolean hasDateTo = filter.getDateTo() != null;
        boolean hasDateRange = hasDateFrom && hasDateTo;
        boolean hasEntityType = filter.getEntityType() != null && !filter.getEntityType().isBlank();
        boolean hasUserRole = filter.getUserRole() != null && !filter.getUserRole().isBlank();

        if (hasSearch && hasClinicId) {
            auditLogPage = auditLogRepository.searchByKeywordAndClinicId(filter.getClinicId(), filter.getSearch(), sortedPageable);
        } else if (hasSearch) {
            auditLogPage = auditLogRepository.searchByKeyword(filter.getSearch(), sortedPageable);
        } else if (hasClinicId && hasActionType && hasDateRange) {
            auditLogPage = auditLogRepository.findByClinicIdAndActionTypeAndCreatedAtBetween(
                    filter.getClinicId(), filter.getActionType(), filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasClinicId && hasDateRange) {
            auditLogPage = auditLogRepository.findByClinicIdAndCreatedAtBetween(
                    filter.getClinicId(), filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasClinicId && hasActionType) {
            auditLogPage = auditLogRepository.findByClinicIdAndActionType(
                    filter.getClinicId(), filter.getActionType(), sortedPageable);
        } else if (hasClinicId) {
            auditLogPage = auditLogRepository.findByClinicId(filter.getClinicId(), sortedPageable);
        } else if (hasActionType && hasDateRange) {
            auditLogPage = auditLogRepository.findByActionTypeAndCreatedAtBetween(
                    filter.getActionType(), filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasEntityType && hasDateRange) {
            auditLogPage = auditLogRepository.findByEntityTypeAndCreatedAtBetween(
                    filter.getEntityType(), filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasUserRole && hasDateRange) {
            auditLogPage = auditLogRepository.findByUserRoleAndCreatedAtBetween(
                    filter.getUserRole(), filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasDateRange) {
            auditLogPage = auditLogRepository.findByCreatedAtBetween(
                    filter.getDateFrom(), filter.getDateTo(), sortedPageable);
        } else if (hasActionType) {
            auditLogPage = auditLogRepository.findByActionType(filter.getActionType(), sortedPageable);
        } else if (hasEntityType) {
            auditLogPage = auditLogRepository.findByEntityType(filter.getEntityType(), sortedPageable);
        } else if (hasUserRole) {
            auditLogPage = auditLogRepository.findByUserRole(filter.getUserRole(), sortedPageable);
        } else {
            auditLogPage = auditLogRepository.findAll(sortedPageable);
        }

        return toPaginatedResponse(auditLogPage.map(this::toResponse));
    }

    /**
     * Get a single audit log entry by ID.
     * The caller is responsible for enforcing tenant isolation.
     */
    public Optional<AuditLogResponse> getAuditLogById(String id) {
        return auditLogRepository.findById(id).map(this::toResponse);
    }

    /**
     * Get the last N audit log entries for a given clinic (for dashboard recent activities).
     */
    public List<AuditLogResponse> getRecentActivities(String clinicId, int limit) {
        Pageable topN = PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<AuditLog> page;
        if (clinicId != null) {
            page = auditLogRepository.findByClinicId(clinicId, topN);
        } else {
            // SUPER_ADMIN dashboard: recent activities across all clinics
            page = auditLogRepository.findAll(topN);
        }
        return page.getContent().stream()
                .map(this::toRecentActivityResponse)
                .collect(Collectors.toList());
    }

    // ========================================================================
    // Internal Helpers
    // ========================================================================

    /** Saves an audit log entry, auto-enriching with current user info and timestamp. */
    private void save(AuditLog auditLog) {
        enrichWithCurrentUser(auditLog);
        auditLog.setCreatedAt(LocalDateTime.now());
        auditLogRepository.save(auditLog);
        log.debug("Audit log saved: actionType={}, entityType={}, entityId={}",
                auditLog.getActionType(), auditLog.getEntityType(), auditLog.getEntityId());
    }

    /** Auto-fills userId, userName, userRole, and clinicId from SecurityContext if not already set. */
    private void enrichWithCurrentUser(AuditLog auditLog) {
        if (auditLog.getUserId() == null) {
            auditLog.setUserId(SecurityUtils.getCurrentUserId());
        }
        if (auditLog.getUserName() == null) {
            auditLog.setUserName(SecurityUtils.getCurrentUserName());
        }
        if (auditLog.getUserRole() == null) {
            auditLog.setUserRole(SecurityUtils.getCurrentUserRole());
        }
        // Clinic-level entries should always have the user's clinicId — but honor
        // an explicit clinicId set by the caller for platform events.
        if (auditLog.getClinicId() == null) {
            auditLog.setClinicId(SecurityUtils.getCurrentClinicId());
        }
    }

    private AuditLogResponse toResponse(AuditLog entity) {
        return AuditLogResponse.builder()
                .id(entity.getId())
                .clinicId(entity.getClinicId())
                .clinicName(entity.getClinicName())
                .userId(entity.getUserId())
                .userName(entity.getUserName())
                .userRole(entity.getUserRole())
                .actionType(entity.getActionType())
                .entityType(entity.getEntityType())
                .entityId(entity.getEntityId())
                .description(entity.getDescription())
                .ipAddress(entity.getIpAddress())
                .userAgent(entity.getUserAgent())
                .metadata(entity.getMetadata())
                .createdAt(entity.getCreatedAt())
                .build();
    }

    /** Builds a lightweight response for dashboard recent activities display. */
    private AuditLogResponse toRecentActivityResponse(AuditLog entity) {
        return AuditLogResponse.builder()
                .actionType(entity.getActionType())
                .userName(entity.getUserName())
                .createdAt(entity.getCreatedAt())
                .build();
    }

    private PaginatedResponse<AuditLogResponse> toPaginatedResponse(Page<AuditLogResponse> page) {
        return PaginatedResponse.<AuditLogResponse>builder()
                .data(page.getContent())
                .pagination(PaginatedResponse.PaginationDetails.builder()
                        .page(page.getNumber() + 1)
                        .limit(page.getSize())
                        .total(page.getTotalElements())
                        .totalPages(page.getTotalPages())
                        .hasNextPage(page.hasNext())
                        .hasPrevPage(page.hasPrevious())
                        .build())
                .build();
    }
}
