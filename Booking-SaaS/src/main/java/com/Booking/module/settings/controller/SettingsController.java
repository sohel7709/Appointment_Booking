package com.Booking.module.settings.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.settings.service.SettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/settings/clinics/{clinicId}")
@RequiredArgsConstructor
@Tag(name = "Clinic Settings", description = "Manage clinic-specific settings")
@SecurityRequirement(name = "BearerAuth")
public class SettingsController {

    private final SettingsService settingsService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Get clinic settings")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSettings(@PathVariable String clinicId) {
        return ResponseEntity.ok(ApiResponse.ok("Settings retrieved", settingsService.getSettings(clinicId)));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN')")
    @Operation(summary = "Update clinic settings")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateSettings(
            @PathVariable String clinicId,
            @RequestBody Map<String, Object> settings) {
        return ResponseEntity.ok(ApiResponse.ok("Settings updated", settingsService.updateSettings(clinicId, settings)));
    }
}
