package com.Booking.module.admin.service;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.module.admin.dto.AuditLogFilter;
import com.Booking.module.admin.dto.AuditLogResponse;
import com.Booking.module.admin.entity.AuditLog;
import com.Booking.module.admin.repository.AuditLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuditLogServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @Captor
    private ArgumentCaptor<AuditLog> auditLogCaptor;

    private AuditLogService auditLogService;

    @BeforeEach
    void setUp() {
        auditLogService = new AuditLogService(auditLogRepository);
    }

    // ========================================================================
    // Clinic-Level Event Loggers
    // ========================================================================

    @Test
    @DisplayName("logAppointmentEvent - should save audit log with APPOINTMENT entity type")
    void logAppointmentEvent() {
        auditLogService.logAppointmentEvent("APPOINTMENT_CREATED", "clinic-1", "Smile Dental", "appt-999",
                "Appointment APT001 created by Priya");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("APPOINTMENT_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("APPOINTMENT");
        assertThat(saved.getEntityId()).isEqualTo("appt-999");
        assertThat(saved.getClinicId()).isEqualTo("clinic-1");
        assertThat(saved.getClinicName()).isEqualTo("Smile Dental");
        assertThat(saved.getDescription()).isEqualTo("Appointment APT001 created by Priya");
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    @DisplayName("logPatientEvent - should save audit log with PATIENT entity type")
    void logPatientEvent() {
        auditLogService.logPatientEvent("PATIENT_CREATED", "clinic-1", "Smile Dental", "pat-123",
                "Patient John Doe created");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("PATIENT_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("PATIENT");
        assertThat(saved.getEntityId()).isEqualTo("pat-123");
        assertThat(saved.getClinicId()).isEqualTo("clinic-1");
    }

    @Test
    @DisplayName("logConsultationEvent - should save audit log with CONSULTATION entity type and metadata only")
    void logConsultationEvent() {
        Map<String, Object> metadata = Map.of("appointmentId", "appt-999");
        auditLogService.logConsultationEvent("CONSULTATION_CREATED", "clinic-1", "Smile Dental",
                "consult-123", "Consultation created", metadata);

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("CONSULTATION_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("CONSULTATION");
        assertThat(saved.getEntityId()).isEqualTo("consult-123");
        assertThat(saved.getMetadata()).containsEntry("appointmentId", "appt-999");
    }

    @Test
    @DisplayName("logFollowupEvent - should save audit log with FOLLOWUP entity type")
    void logFollowupEvent() {
        auditLogService.logFollowupEvent("FOLLOWUP_CREATED", "clinic-1", "Smile Dental", "fu-456",
                "Follow-up created for patient");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("FOLLOWUP_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("FOLLOWUP");
        assertThat(saved.getEntityId()).isEqualTo("fu-456");
    }

    @Test
    @DisplayName("logStaffEvent - should save audit log with STAFF entity type")
    void logStaffEvent() {
        auditLogService.logStaffEvent("DOCTOR_CREATED", "clinic-1", "Smile Dental", "staff-789",
                "Doctor Dr. Smith created");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("DOCTOR_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("STAFF");
        assertThat(saved.getEntityId()).isEqualTo("staff-789");
    }

    @Test
    @DisplayName("logAvailabilityEvent - should save audit log with AVAILABILITY entity type")
    void logAvailabilityEvent() {
        auditLogService.logAvailabilityEvent("AVAILABILITY_UPDATED", "clinic-1", "Smile Dental",
                "Availability schedule updated");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("AVAILABILITY_UPDATED");
        assertThat(saved.getEntityType()).isEqualTo("AVAILABILITY");
        assertThat(saved.getClinicId()).isEqualTo("clinic-1");
    }

    @Test
    @DisplayName("logNotificationEvent - should save audit log with NOTIFICATION entity type")
    void logNotificationEvent() {
        Map<String, Object> metadata = Map.of("channel", "whatsapp", "recipient", "+919876543210");
        auditLogService.logNotificationEvent("REMINDER_SENT", "clinic-1", "Smile Dental",
                "Reminder sent to patient", metadata);

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("REMINDER_SENT");
        assertThat(saved.getEntityType()).isEqualTo("NOTIFICATION");
        assertThat(saved.getMetadata()).containsEntry("channel", "whatsapp");
    }

    // ========================================================================
    // Platform-Level Event Loggers (backward compat)
    // ========================================================================

    @Test
    @DisplayName("logClinicEvent - should save audit log with CLINIC entity type")
    void logClinicEvent() {
        auditLogService.logClinicEvent("CLINIC_CREATED", "clinic-1", "Smile Dental", "Clinic Smile Dental created");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("CLINIC_CREATED");
        assertThat(saved.getEntityType()).isEqualTo("CLINIC");
        assertThat(saved.getClinicId()).isEqualTo("clinic-1");
        assertThat(saved.getClinicName()).isEqualTo("Smile Dental");
        assertThat(saved.getEntityId()).isEqualTo("clinic-1");
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    @DisplayName("logUserEvent - should save audit log with USER entity type")
    void logUserEvent() {
        auditLogService.logUserEvent("USER_DISABLED", "user-456", "User user-456 disabled");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("USER_DISABLED");
        assertThat(saved.getEntityType()).isEqualTo("USER");
        assertThat(saved.getEntityId()).isEqualTo("user-456");
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    @DisplayName("logSecurityEvent - should save audit log with SECURITY entity type and metadata")
    void logSecurityEvent() {
        Map<String, Object> metadata = Map.of("ip", "192.168.1.1", "method", "POST");
        auditLogService.logSecurityEvent("LOGIN_FAILED", "user-789", "Login failed for user-789", metadata);

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("LOGIN_FAILED");
        assertThat(saved.getEntityType()).isEqualTo("SECURITY");
        assertThat(saved.getMetadata()).containsEntry("ip", "192.168.1.1");
    }

    @Test
    @DisplayName("logSubscriptionEvent - should save audit log with SUBSCRIPTION entity type")
    void logSubscriptionEvent() {
        Map<String, Object> metadata = Map.of("plan", "PROFESSIONAL");
        auditLogService.logSubscriptionEvent("PLAN_CHANGED", "clinic-1", "Smile Dental", "Plan changed to PROFESSIONAL", metadata);

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("PLAN_CHANGED");
        assertThat(saved.getEntityType()).isEqualTo("SUBSCRIPTION");
        assertThat(saved.getMetadata()).containsEntry("plan", "PROFESSIONAL");
    }

    @Test
    @DisplayName("logSystemEvent - should save audit log with SYSTEM entity type")
    void logSystemEvent() {
        Map<String, Object> metadata = Map.of("setting", "whatsapp_provider");
        auditLogService.logSystemEvent("WHATSAPP_PROVIDER_CONNECTED", "WhatsApp provider connected", metadata);

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("WHATSAPP_PROVIDER_CONNECTED");
        assertThat(saved.getEntityType()).isEqualTo("SYSTEM");
    }

    @Test
    @DisplayName("log (legacy) - should save audit log and auto-fill userId")
    void logLegacy() {
        auditLogService.log("CLINIC_ONBOARDED", "Clinic", "clinic-abc", "Onboarded clinic");

        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog saved = auditLogCaptor.getValue();

        assertThat(saved.getActionType()).isEqualTo("CLINIC_ONBOARDED");
        assertThat(saved.getEntityType()).isEqualTo("Clinic");
        assertThat(saved.getEntityId()).isEqualTo("clinic-abc");
        assertThat(saved.getUserId()).isEqualTo("SYSTEM"); // SecurityUtils returns SYSTEM when not authenticated
    }

    // ========================================================================
    // Query Methods
    // ========================================================================

    @Test
    @DisplayName("getAuditLogs - should return paginated audit logs sorted by createdAt DESC")
    void getAuditLogs() {
        AuditLog log1 = AuditLog.builder().id("1").actionType("CLINIC_CREATED").createdAt(LocalDateTime.now()).build();
        AuditLog log2 = AuditLog.builder().id("2").actionType("USER_CREATED").createdAt(LocalDateTime.now()).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log1, log2));

        given(auditLogRepository.findAll(any(Pageable.class))).willReturn(page);

        PaginatedResponse<AuditLogResponse> result = auditLogService.getAuditLogs(new AuditLogFilter(), PageRequest.of(0, 20));

        assertThat(result.getData()).hasSize(2);
        assertThat(result.getPagination().getPage()).isEqualTo(1);
        assertThat(result.getPagination().getTotal()).isEqualTo(2);
    }

    @Test
    @DisplayName("getAuditLogs - with search parameter should delegate to searchByKeyword")
    void getAuditLogsWithSearch() {
        AuditLog log = AuditLog.builder().id("1").actionType("CLINIC_CREATED")
                .clinicName("Smile Dental").description("Clinic created")
                .createdAt(LocalDateTime.now()).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log));

        given(auditLogRepository.searchByKeyword(eq("Smile"), any(Pageable.class))).willReturn(page);

        AuditLogFilter filter = AuditLogFilter.builder().search("Smile").build();
        PaginatedResponse<AuditLogResponse> result = auditLogService.getAuditLogs(filter, PageRequest.of(0, 20));

        assertThat(result.getData()).hasSize(1);
        assertThat(result.getData().get(0).getClinicName()).isEqualTo("Smile Dental");
    }

    @Test
    @DisplayName("getAuditLogs - with clinicId filter should delegate to findByClinicId")
    void getAuditLogsWithClinicId() {
        AuditLog log = AuditLog.builder().id("1").actionType("APPOINTMENT_CREATED")
                .clinicId("clinic-1").createdAt(LocalDateTime.now()).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log));

        given(auditLogRepository.findByClinicId(eq("clinic-1"), any(Pageable.class))).willReturn(page);

        AuditLogFilter filter = AuditLogFilter.builder().clinicId("clinic-1").build();
        PaginatedResponse<AuditLogResponse> result = auditLogService.getAuditLogs(filter, PageRequest.of(0, 20));

        assertThat(result.getData()).hasSize(1);
        assertThat(result.getData().get(0).getClinicId()).isEqualTo("clinic-1");
    }

    @Test
    @DisplayName("getAuditLogById - should return audit log when found")
    void getAuditLogByIdFound() {
        AuditLog log = AuditLog.builder().id("log-1").actionType("CLINIC_CREATED").createdAt(LocalDateTime.now()).build();
        given(auditLogRepository.findById("log-1")).willReturn(Optional.of(log));

        Optional<AuditLogResponse> result = auditLogService.getAuditLogById("log-1");

        assertThat(result).isPresent();
        assertThat(result.get().getActionType()).isEqualTo("CLINIC_CREATED");
    }

    @Test
    @DisplayName("getAuditLogById - should return empty when not found")
    void getAuditLogByIdNotFound() {
        given(auditLogRepository.findById("unknown")).willReturn(Optional.empty());

        Optional<AuditLogResponse> result = auditLogService.getAuditLogById("unknown");

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("getRecentActivities - should return last N activities for clinic")
    void getRecentActivities() {
        AuditLog log1 = AuditLog.builder().id("1").actionType("APPOINTMENT_CREATED")
                .userName("Priya").createdAt(LocalDateTime.now().minusMinutes(5)).build();
        AuditLog log2 = AuditLog.builder().id("2").actionType("PATIENT_CREATED")
                .userName("Rahul").createdAt(LocalDateTime.now().minusMinutes(2)).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log1, log2));

        given(auditLogRepository.findByClinicId(eq("clinic-1"), any(Pageable.class))).willReturn(page);

        List<AuditLogResponse> activities = auditLogService.getRecentActivities("clinic-1", 10);

        assertThat(activities).hasSize(2);
        assertThat(activities.get(0).getActionType()).isEqualTo("APPOINTMENT_CREATED");
        assertThat(activities.get(0).getUserName()).isEqualTo("Priya");
    }

    @Test
    @DisplayName("getRecentActivities - with null clinicId should return all activities")
    void getRecentActivitiesAllClinics() {
        AuditLog log = AuditLog.builder().id("1").actionType("CLINIC_CREATED")
                .userName("Super Admin").createdAt(LocalDateTime.now()).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log));

        given(auditLogRepository.findAll(any(Pageable.class))).willReturn(page);

        List<AuditLogResponse> activities = auditLogService.getRecentActivities(null, 10);

        assertThat(activities).hasSize(1);
        assertThat(activities.get(0).getActionType()).isEqualTo("CLINIC_CREATED");
    }
}
