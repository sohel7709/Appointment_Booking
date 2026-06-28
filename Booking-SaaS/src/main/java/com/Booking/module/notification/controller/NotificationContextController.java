package com.Booking.module.notification.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.notification.entity.Notification;
import com.Booking.module.notification.service.NotificationService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications (Context)", description = "Notification APIs — clinicId auto-resolved from JWT")
@SecurityRequirement(name = "BearerAuth")
public class NotificationContextController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get all notifications for the current clinic (clinicId from JWT)")
    public ResponseEntity<ApiResponse<List<Notification>>> getClinicNotifications() {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.ok("Notifications retrieved",
                notificationService.getClinicNotifications(clinicId)));
    }

    @GetMapping("/unread-count")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get unread notification count for the current clinic")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount() {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.ok("Unread count retrieved",
                notificationService.getUnreadCount(clinicId)));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Mark a notification as read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable String id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.ok("Notification marked as read", null));
    }

    @PostMapping("/mark-all-read")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Mark all notifications as read for the current clinic")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead() {
        String clinicId = resolveClinicId();
        notificationService.markAllAsRead(clinicId);
        return ResponseEntity.ok(ApiResponse.ok("All notifications marked as read", null));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}
