package com.Booking.module.whatsapp.controller;

import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.whatsapp.dto.QuotaUsageResponse;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import com.Booking.module.whatsapp.repository.WhatsAppNotificationLogRepository;
import com.Booking.module.whatsapp.service.WhatsAppNotificationService;
import com.Booking.module.whatsapp.service.WhatsAppQuotaService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.YearMonth;
import java.util.List;

/**
 * Staff/admin WhatsApp notification surface (WhatsApp spec §5.2, §5.3):
 * delivery-log dashboard, per-appointment log, manual resend, and quota widget.
 * {@code clinicId} is resolved from the JWT.
 */
@RestController
@RequestMapping("/whatsapp")
@RequiredArgsConstructor
@Tag(name = "WhatsApp Notifications", description = "Delivery logs, resend, quota — clinicId from JWT")
@SecurityRequirement(name = "BearerAuth")
public class WhatsAppNotificationController {

    private final WhatsAppNotificationLogRepository logRepository;
    private final WhatsAppNotificationService notificationService;
    private final WhatsAppQuotaService quotaService;
    private final ClinicRepository clinicRepository;

    @GetMapping("/notifications")
    @Operation(summary = "List WhatsApp delivery logs for the current clinic (optional status/type filter)")
    public ResponseEntity<ApiResponse<Page<WhatsAppNotificationLog>>> list(
            @RequestParam(required = false) WhatsAppDeliveryStatus status,
            @RequestParam(required = false) WhatsAppNotificationType type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String clinicId = resolveClinicId();
        Pageable pageable = PageRequest.of(page, size);
        Page<WhatsAppNotificationLog> result;
        if (status != null) {
            result = logRepository.findByClinicIdAndStatusOrderByCreatedAtDesc(clinicId, status, pageable);
        } else if (type != null) {
            result = logRepository.findByClinicIdAndTypeOrderByCreatedAtDesc(clinicId, type, pageable);
        } else {
            result = logRepository.findByClinicIdOrderByCreatedAtDesc(clinicId, pageable);
        }
        return ResponseEntity.ok(ApiResponse.ok("WhatsApp logs retrieved", result));
    }

    @GetMapping("/appointments/{appointmentId}/notifications")
    @Operation(summary = "Full WhatsApp log for a single appointment")
    public ResponseEntity<ApiResponse<List<WhatsAppNotificationLog>>> byAppointment(
            @PathVariable String appointmentId) {
        return ResponseEntity.ok(ApiResponse.ok("Appointment notifications retrieved",
                logRepository.findByAppointmentIdOrderByCreatedAtDesc(appointmentId)));
    }

    @PostMapping("/notifications/{id}/resend")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    @Operation(summary = "Manually resend a failed/held WhatsApp message (Feature #9)")
    public ResponseEntity<ApiResponse<WhatsAppNotificationLog>> resend(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Message re-queued", notificationService.resend(id)));
    }

    @GetMapping("/quota")
    @Operation(summary = "Current month WhatsApp quota usage for the current clinic")
    public ResponseEntity<ApiResponse<QuotaUsageResponse>> quota() {
        String clinicId = resolveClinicId();
        int limit = clinicRepository.findById(clinicId).map(Clinic::getWhatsappQuota).orElse(0);
        QuotaUsageResponse body = QuotaUsageResponse.builder()
                .clinicId(clinicId)
                .month(YearMonth.now().toString())
                .used(quotaService.usedThisMonth(clinicId))
                .limit(limit)
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Quota usage retrieved", body));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}
