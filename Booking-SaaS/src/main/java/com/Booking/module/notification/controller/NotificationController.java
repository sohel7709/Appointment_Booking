package com.Booking.module.notification.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.notification.entity.Notification;
import com.Booking.module.notification.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/notifications/clinics/{clinicId}")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Manage clinic and user notifications")
@SecurityRequirement(name = "BearerAuth")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Get all notifications for a clinic")
    public ResponseEntity<ApiResponse<List<Notification>>> getClinicNotifications(@PathVariable String clinicId) {
        return ResponseEntity.ok(ApiResponse.ok("Notifications retrieved", notificationService.getClinicNotifications(clinicId)));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Mark a notification as read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable String clinicId, @PathVariable String id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.ok("Notification marked as read", null));
    }
}
