package com.Booking.module.availability.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.availability.dto.DoctorAvailabilityResponse;
import com.Booking.module.availability.dto.DoctorScheduleResponse;
import com.Booking.module.availability.dto.HolidayRequest;
import com.Booking.module.availability.dto.HolidayResponse;
import com.Booking.module.availability.dto.LeaveConflictResponse;
import com.Booking.module.availability.dto.LeaveRequest;
import com.Booking.module.availability.dto.LeaveResponse;
import com.Booking.module.availability.dto.ScheduleSetupRequest;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.service.DoctorAvailabilityService;
import com.Booking.module.availability.service.HolidayService;
import com.Booking.module.availability.service.LeaveService;
import com.Booking.module.availability.service.ScheduleService;
import com.Booking.module.availability.service.SlotService;
import com.Booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * REST API for Doctor Availability & Slot Engine.
 *
 * <p>Base path: {@code /availability}
 *
 * <p>Schedule setup is restricted to SUPER_ADMIN and CLINIC_ADMIN.
 * Slot viewing is available to all authenticated clinic staff.
 */
@RestController
@RequestMapping("/availability")
@RequiredArgsConstructor
@Tag(name = "Doctor Availability", description = "Weekly schedule, holidays, leaves and slot generation")
@SecurityRequirement(name = "BearerAuth")
public class DoctorAvailabilityController {

    private final DoctorAvailabilityService availabilityService;
    private final LeaveService             leaveService;
    private final HolidayService           holidayService;
    private final SlotService              slotService;
    private final ScheduleService          scheduleService;

    // ═════════════════════════════════════════════════════════════════════
    // Helper
    // ═════════════════════════════════════════════════════════════════════

    private String resolveClinicId(String clinicId) {
        if (clinicId != null && !clinicId.isBlank()) return clinicId;
        String fromJwt = SecurityUtils.getCurrentClinicId();
        if (fromJwt != null && !fromJwt.isBlank()) return fromJwt;
        throw new com.Booking.common.exception.BadRequestException(
                "clinicId is required — pass it as a query parameter or authenticate with a clinic-scoped account");
    }

    // ═════════════════════════════════════════════════════════════════════
    // Availability Schedule
    // ═════════════════════════════════════════════════════════════════════

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR')")
    @Operation(summary = "Create or replace availability",
               description = "Creates or overwrites the doctor's weekly working-hour schedule and slot duration.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> createAvailability(
            @RequestParam String clinicId,
            @RequestParam String doctorId,
            @Valid @RequestBody ScheduleSetupRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Availability created",
                        availabilityService.setupSchedule(clinicId, doctorId, request)));
    }

    @GetMapping("/{doctorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(summary = "Get availability configuration",
               description = "Returns the full availability config for a doctor.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> getAvailability(
            @RequestParam(required = false) String clinicId,
            @PathVariable String doctorId) {

        String resolvedClinicId = resolveClinicId(clinicId);
        return ResponseEntity.ok(ApiResponse.success("Availability retrieved",
                availabilityService.getSchedule(resolvedClinicId, doctorId)));
    }

    @PutMapping("/{doctorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN')")
    @Operation(summary = "Update availability",
               description = "Updates the doctor's weekly schedule and slot duration.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> updateAvailability(
            @RequestParam String clinicId,
            @PathVariable String doctorId,
            @Valid @RequestBody ScheduleSetupRequest request) {

        return ResponseEntity.ok(ApiResponse.success("Availability updated",
                availabilityService.setupSchedule(clinicId, doctorId, request)));
    }

    // ═════════════════════════════════════════════════════════════════════
    // Leaves
    // ═════════════════════════════════════════════════════════════════════

    @PostMapping("/leaves")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR')")
    @Operation(summary = "Add a leave entry",
               description = "Records a leave period [startDate, endDate]. The doctor is unavailable on all dates in the range.")
    public ResponseEntity<ApiResponse<LeaveResponse>> createLeave(
            @RequestParam String clinicId,
            @RequestParam String doctorId,
            @Valid @RequestBody LeaveRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Leave created",
                        leaveService.createLeave(clinicId, doctorId, request)));
    }

    @GetMapping("/leaves")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(summary = "Get all leaves for a doctor",
               description = "Returns all leave entries for a doctor.")
    public ResponseEntity<ApiResponse<List<LeaveResponse>>> getLeaves(
            @RequestParam(required = false) String clinicId,
            @RequestParam(required = false) String doctorId) {

        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = doctorId != null ? doctorId : SecurityUtils.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success("Leaves retrieved",
                leaveService.getLeaves(resolvedClinicId, resolvedDoctorId)));
    }

    @DeleteMapping("/leaves/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR')")
    @Operation(summary = "Delete a leave entry",
               description = "Deletes a leave entry by its ID. clinicId is optional — resolved from JWT if not provided.")
    public ResponseEntity<Void> deleteLeave(
            @RequestParam(required = false) String clinicId,
            @PathVariable String id) {

        leaveService.deleteLeave(resolveClinicId(clinicId), id);
        return ResponseEntity.noContent().build();
    }

    // ═════════════════════════════════════════════════════════════════════
    // Holidays
    // ═════════════════════════════════════════════════════════════════════

    @PostMapping("/holidays")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN')")
    @Operation(summary = "Add a clinic holiday",
               description = "Blocks a specific date as a clinic-wide holiday. No slots are generated on this day for any doctor.")
    public ResponseEntity<ApiResponse<HolidayResponse>> createHoliday(
            @RequestParam String clinicId,
            @Valid @RequestBody HolidayRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Holiday created",
                        holidayService.createHoliday(clinicId, request)));
    }

    @GetMapping("/holidays")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(summary = "Get all holidays for a clinic",
               description = "Returns all holiday dates for a clinic.")
    public ResponseEntity<ApiResponse<List<HolidayResponse>>> getHolidays(
            @RequestParam(required = false) String clinicId) {

        return ResponseEntity.ok(ApiResponse.success("Holidays retrieved",
                holidayService.getHolidays(resolveClinicId(clinicId))));
    }

    @DeleteMapping("/holidays/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN')")
    @Operation(summary = "Delete a holiday",
               description = "Removes a holiday entry by its ID.")
    public ResponseEntity<Void> deleteHoliday(
            @RequestParam String clinicId,
            @PathVariable String id) {

        holidayService.deleteHoliday(clinicId, id);
        return ResponseEntity.noContent().build();
    }

    // ═════════════════════════════════════════════════════════════════════
    // Slot Generation
    // ═════════════════════════════════════════════════════════════════════

    @GetMapping("/slots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(
            summary = "Get available slots for a date",
            description = "Generates time-slots for the doctor on the given date. " +
                          "Each slot is AVAILABLE or BOOKED. " +
                          "Returns an empty list if the doctor is off, on holiday, or on leave. " +
                          "Date must be today or in the future. " +
                          "clinicId is optional — if not provided, it will be resolved from the JWT token.")
    public ResponseEntity<ApiResponse<List<TimeSlotResponse>>> getSlots(
            @RequestParam(required = false) String clinicId,
            @RequestParam String doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        String resolvedClinicId = resolveClinicId(clinicId);
        List<TimeSlotResponse> slots = slotService.getSlots(resolvedClinicId, doctorId, date);
        return ResponseEntity.ok(ApiResponse.success("Slots retrieved", slots));
    }

    // ═════════════════════════════════════════════════════════════════════
    // Schedule Calendar View (P1)
    // ═════════════════════════════════════════════════════════════════════

    @GetMapping("/schedule")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(
            summary = "Get doctor schedule calendar view",
            description = "Returns a combined calendar view for a doctor over a date range, " +
                          "merging weekly availability, holidays, leaves, and booked appointments. " +
                          "Defaults to a 30-day window starting from today if no dates are provided.")
    public ResponseEntity<ApiResponse<DoctorScheduleResponse>> getSchedule(
            @RequestParam String clinicId,
            @RequestParam String doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        if (startDate == null) {
            startDate = LocalDate.now();
        }
        if (endDate == null) {
            endDate = startDate.plusDays(29); // 30-day window
        }

        DoctorScheduleResponse schedule = scheduleService.getSchedule(clinicId, doctorId, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Schedule retrieved", schedule));
    }

    // ═════════════════════════════════════════════════════════════════════
    // Leave Conflict Checking (P1)
    // ═════════════════════════════════════════════════════════════════════

    @GetMapping("/leaves/conflicts")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR')")
    @Operation(
            summary = "Check leave conflicts",
            description = "Checks for existing appointments that overlap with a proposed leave date range. " +
                          "Returns a list of conflicting appointments so the frontend can display a warning modal. " +
                          "This is a read-only check — it does not create or modify any leave.")
    public ResponseEntity<ApiResponse<LeaveConflictResponse>> checkLeaveConflicts(
            @RequestParam String clinicId,
            @RequestParam String doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        LeaveConflictResponse conflicts = leaveService.checkConflicts(clinicId, doctorId, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Leave conflicts checked", conflicts));
    }
}
