package com.Booking.module.whatsapp.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.whatsapp.dto.UpdateNotificationSettingRequest;
import com.Booking.module.whatsapp.entity.ClinicNotificationSettings;
import com.Booking.module.whatsapp.service.WhatsAppSettingsService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Per-clinic WhatsApp notification settings (WhatsApp spec Feature #12, §5.3).
 */
@RestController
@RequestMapping("/whatsapp/settings")
@RequiredArgsConstructor
@Tag(name = "WhatsApp Settings", description = "Enable/disable notification types per clinic")
@SecurityRequirement(name = "BearerAuth")
public class WhatsAppSettingsController {

    private final WhatsAppSettingsService settingsService;

    @GetMapping
    @Operation(summary = "List notification-type settings for the current clinic")
    public ResponseEntity<ApiResponse<List<ClinicNotificationSettings>>> get() {
        return ResponseEntity.ok(ApiResponse.ok("Settings retrieved",
                settingsService.getSettings(resolveClinicId())));
    }

    @PatchMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Enable or disable a notification type for the current clinic")
    public ResponseEntity<ApiResponse<ClinicNotificationSettings>> update(
            @Valid @RequestBody UpdateNotificationSettingRequest request) {
        ClinicNotificationSettings updated = settingsService.setEnabled(
                resolveClinicId(), request.getType(), request.getEnabled());
        return ResponseEntity.ok(ApiResponse.ok("Setting updated", updated));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}
