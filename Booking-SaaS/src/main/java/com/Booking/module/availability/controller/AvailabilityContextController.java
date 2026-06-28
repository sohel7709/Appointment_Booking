package com.Booking.module.availability.controller;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.availability.dto.AddHolidayRequest;
import com.Booking.module.availability.dto.DoctorAvailabilityResponse;
import com.Booking.module.availability.dto.DoctorScheduleResponse;
import com.Booking.module.availability.dto.HolidayResponse;
import com.Booking.module.availability.dto.LeaveConflictResponse;
import com.Booking.module.availability.dto.LeaveResponse;
import com.Booking.module.availability.dto.RequestLeaveRequest;
import com.Booking.module.availability.dto.ScheduleSetupRequest;
import com.Booking.module.availability.dto.SlotDurationRequest;
import com.Booking.module.availability.dto.WeeklyScheduleResponse;
import com.Booking.module.availability.entity.DaySchedule;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.entity.Session;
import com.Booking.module.availability.repository.ClinicHolidayRepository;
import com.Booking.module.availability.repository.DoctorAvailabilityRepository;
import com.Booking.module.availability.repository.DoctorLeaveRepository;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.service.DoctorAvailabilityService;
import com.Booking.module.availability.service.HolidayService;
import com.Booking.module.availability.service.LeaveService;
import com.Booking.module.availability.service.ScheduleService;
import com.Booking.module.availability.service.SlotService;
import com.Booking.security.ClinicContext;
import com.Booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Convenience endpoints for the Availability page.
 * <p>
 * Auto-resolves clinicId from the JWT token via {@link ClinicContext}.
 * Doctor ID is auto-resolved from the JWT for DOCTOR role, or can be passed
 * as a query parameter for ADMIN roles.
 * </p>
 * Base path: {@code /availability/context}
 */
@RestController
@RequestMapping("/availability/context")
@RequiredArgsConstructor
@Tag(name = "Availability (Context)", description = "Availability APIs — clinicId auto-resolved from JWT, doctorId from JWT or query param")
@SecurityRequirement(name = "BearerAuth")
public class AvailabilityContextController {

    private final DoctorAvailabilityRepository availabilityRepository;
    private final DoctorAvailabilityService availabilityService;
    private final LeaveService leaveService;
    private final HolidayService holidayService;
    private final ScheduleService scheduleService;
    private final SlotService slotService;
    private final DoctorLeaveRepository doctorLeaveRepository;
    private final ClinicHolidayRepository clinicHolidayRepository;

    // ── Helpers ──────────────────────────────────────────────────────────────

    /**
     * Resolves the clinic ID. For clinic-scoped users (CLINIC_ADMIN, DOCTOR,
     * RECEPTIONIST), it's taken from the JWT context. For SUPER_ADMIN,
     * it must be passed as a query parameter.
     */
    private String resolveClinicId(String clinicIdParam) {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId != null && !clinicId.isBlank()) {
            return clinicId;
        }
        // Fallback to query parameter (required for SUPER_ADMIN who have no
        // clinicId claim in their JWT)
        if (clinicIdParam != null && !clinicIdParam.isBlank()) {
            return clinicIdParam;
        }
        throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
    }

    /**
     * Resolves the doctor ID. For DOCTOR role, it's taken from the JWT.
     * For ADMIN roles, it must be passed as a query parameter.
     */
    private String resolveDoctorId(String doctorIdParam) {
        String currentUserId = SecurityUtils.getCurrentUserId();
        // If a doctorId is explicitly provided, use it (admin managing another doctor)
        if (doctorIdParam != null && !doctorIdParam.isBlank()) {
            return doctorIdParam;
        }
        // Otherwise, use the current user's ID (doctor managing themselves)
        return currentUserId;
    }

    // ── 1. Get Weekly Schedule / Availability Settings ───────────────────────

    @GetMapping("/schedule")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get weekly availability settings",
               description = "Returns the doctor's full availability config (weeklySchedule + slotDurationMinutes). " +
                             "Returns an empty weeklySchedule array if not yet configured. " +
                             "Doctor ID is auto-resolved from JWT for DOCTOR role, or passed as query param for ADMIN.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> getWeeklySchedule(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        DoctorAvailability availability = availabilityRepository
                .findByClinicIdAndDoctorId(resolvedClinicId, resolvedDoctorId)
                .orElse(null);

        if (availability == null) {
            // Return empty but valid response so frontend can show the blank schedule editor
            DoctorAvailabilityResponse empty = DoctorAvailabilityResponse.builder()
                    .clinicId(resolvedClinicId)
                    .doctorId(resolvedDoctorId)
                    .weeklySchedule(List.of())
                    .slotDurationMinutes(30)
                    .build();
            return ResponseEntity.ok(ApiResponse.success("Schedule retrieved", empty));
        }

        return ResponseEntity.ok(ApiResponse.success("Schedule retrieved",
                availabilityService.toResponse(availability)));
    }

    // ── 2. Get Holidays ──────────────────────────────────────────────────────

    @GetMapping("/holidays")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get holidays",
               description = "Returns the list of clinic holiday dates.")
    public ResponseEntity<ApiResponse<List<HolidayResponse>>> getHolidays(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);

        List<HolidayResponse> holidays = clinicHolidayRepository.findByClinicId(resolvedClinicId)
                .stream()
                .map(ch -> HolidayResponse.builder()
                        .id(ch.getId())
                        .doctorId(null)
                        .date(ch.getHolidayDate())
                        .reason(ch.getHolidayName())
                        .isFullDay(true)
                        .startTime(null)
                        .endTime(null)
                        .build())
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Holidays retrieved", holidays));
    }

    // ── 3. Get Leaves ────────────────────────────────────────────────────────

    @GetMapping("/leaves")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get leaves",
               description = "Returns the list of leave entries for a doctor.")
    public ResponseEntity<ApiResponse<List<LeaveResponse>>> getLeaves(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        List<LeaveResponse> leaves = doctorLeaveRepository.findByClinicIdAndDoctorId(resolvedClinicId, resolvedDoctorId)
                .stream()
                .map(leave -> LeaveResponse.builder()
                        .id(leave.getId())
                        .doctorId(resolvedDoctorId)
                        .startDate(leave.getStartDate())
                        .endDate(leave.getEndDate())
                        .reason(leave.getReason())
                        .status("approved")
                        .createdAt(leave.getCreatedAt() != null ? leave.getCreatedAt() : LocalDateTime.now())
                        .build())
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Leaves retrieved", leaves));
    }

    // ── 4. Save Schedule — POST /availability/context/schedule (doctor's own) ──

    @PostMapping("/schedule")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Save weekly schedule",
               description = "Creates or overwrites the doctor's weekly working-hour schedule and slot duration. " +
                             "Doctor ID is auto-resolved from JWT for DOCTOR role, or passed as query param for ADMIN. " +
                             "This is the primary endpoint used by the frontend availability page.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> saveSchedule(
            @Valid @RequestBody ScheduleSetupRequest request,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        return ResponseEntity.ok(ApiResponse.success("Schedule saved",
                availabilityService.setupSchedule(resolvedClinicId, resolvedDoctorId, request)));
    }

    // ── 5. Create / Update Availability (Context) — legacy POST /availability/context ──

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Create or replace availability (base path)",
               description = "Creates or overwrites the doctor's weekly working-hour schedule and slot duration.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> createAvailability(
            @Valid @RequestBody ScheduleSetupRequest request,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Availability created",
                        availabilityService.setupSchedule(resolvedClinicId, resolvedDoctorId, request)));
    }

    // ── 6. Update Availability (PATCH = upsert weekly schedule + slot duration) ──

    @PatchMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Update availability (upsert)",
               description = "Updates or creates the doctor's weekly schedule and slot duration. " +
                             "Accepts the same body as POST (weeklySchedule + slotDurationMinutes). " +
                             "Returns 200 for update, creates if not exists.")
    public ResponseEntity<ApiResponse<DoctorAvailabilityResponse>> updateAvailability(
            @Valid @RequestBody ScheduleSetupRequest request,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        return ResponseEntity.ok(ApiResponse.success("Availability updated",
                availabilityService.setupSchedule(resolvedClinicId, resolvedDoctorId, request)));
    }

    // ── 5. Add Holiday ───────────────────────────────────────────────────────

    @PostMapping("/holidays")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Add a holiday",
               description = "Blocks a specific date as a clinic holiday.")
    public ResponseEntity<ApiResponse<HolidayResponse>> addHoliday(
            @Valid @RequestBody AddHolidayRequest request,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);

        // Use the HolidayService to create the holiday
        com.Booking.module.availability.dto.HolidayRequest holidayRequest =
                com.Booking.module.availability.dto.HolidayRequest.builder()
                        .holidayDate(request.getDate())
                        .holidayName(request.getReason() != null ? request.getReason() : "Holiday")
                        .build();

        HolidayResponse response = holidayService.createHoliday(resolvedClinicId, holidayRequest);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Holiday added", response));
    }

    // ── 6. Delete Holiday ────────────────────────────────────────────────────

    @DeleteMapping("/holidays/{holidayId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Delete a holiday",
               description = "Removes a blocked holiday date by its ID.")
    public ResponseEntity<Void> deleteHoliday(
            @PathVariable String holidayId,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);

        holidayService.deleteHoliday(resolvedClinicId, holidayId);
        return ResponseEntity.noContent().build();
    }

    // ── 7. Request Leave ─────────────────────────────────────────────────────

    @PostMapping("/leaves")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Request leave",
               description = "Creates a leave entry for a doctor.")
    public ResponseEntity<ApiResponse<LeaveResponse>> requestLeave(
            @Valid @RequestBody RequestLeaveRequest request,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        com.Booking.module.availability.dto.LeaveRequest leaveRequest =
                com.Booking.module.availability.dto.LeaveRequest.builder()
                        .startDate(request.getStartDate())
                        .endDate(request.getEndDate())
                        .reason(request.getReason())
                        .build();

        LeaveResponse response = leaveService.createLeave(resolvedClinicId, resolvedDoctorId, leaveRequest);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Leave requested", response));
    }

    // ── 8. Delete Leave ──────────────────────────────────────────────────────

    @DeleteMapping("/leaves/{leaveId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Delete a leave entry",
               description = "Removes a leave entry by its ID.")
    public ResponseEntity<Void> deleteLeave(
            @PathVariable String leaveId,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId) {
        String resolvedClinicId = resolveClinicId(clinicId);

        leaveService.deleteLeave(resolvedClinicId, leaveId);
        return ResponseEntity.noContent().build();
    }

    // ── 9. Get Calendar Schedule (Context) ───────────────────────────────────

    @GetMapping("/calendar")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get doctor calendar schedule",
               description = "Returns a combined calendar view for a doctor over a date range, " +
                             "merging weekly availability, holidays, leaves, and booked appointments. " +
                             "Defaults to a 30-day window starting from today if no dates are provided. " +
                             "Doctor ID is auto-resolved from JWT for DOCTOR role, or passed as query param for ADMIN.")
    public ResponseEntity<ApiResponse<DoctorScheduleResponse>> getCalendarSchedule(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate endDate) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        if (startDate == null) {
            startDate = LocalDate.now();
        }
        if (endDate == null) {
            endDate = startDate.plusDays(29);
        }

        DoctorScheduleResponse schedule = scheduleService.getSchedule(resolvedClinicId, resolvedDoctorId, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Calendar schedule retrieved", schedule));
    }

    // ── 10. Get Time Slots (Context) ─────────────────────────────────────────

    @GetMapping("/slots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get available slots for a date",
               description = "Generates time-slots for the doctor on the given date. " +
                             "Doctor ID is auto-resolved from JWT for DOCTOR role, or passed as query param for ADMIN. " +
                             "Date must be today or in the future.")
    public ResponseEntity<ApiResponse<List<TimeSlotResponse>>> getSlots(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate date) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        List<TimeSlotResponse> slots = slotService.getSlots(resolvedClinicId, resolvedDoctorId, date);
        return ResponseEntity.ok(ApiResponse.success("Slots retrieved", slots));
    }

    // ── 11. Check Leave Conflicts (Context) ──────────────────────────────────

    @GetMapping("/leaves/conflicts")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR')")
    @Operation(summary = "Check leave conflicts",
               description = "Checks for existing appointments that overlap with a proposed leave date range. " +
                             "Returns a list of conflicting appointments so the frontend can display a warning modal. " +
                             "Doctor ID is auto-resolved from JWT for DOCTOR role, or passed as query param for ADMIN.")
    public ResponseEntity<ApiResponse<LeaveConflictResponse>> checkLeaveConflicts(
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String clinicId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate endDate) {
        String resolvedClinicId = resolveClinicId(clinicId);
        String resolvedDoctorId = resolveDoctorId(doctorId);

        LeaveConflictResponse conflicts = leaveService.checkConflicts(resolvedClinicId, resolvedDoctorId, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Leave conflicts checked", conflicts));
    }

    // ── Internal DTO for slot duration response ──────────────────────────────

    @lombok.Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    public static class SlotDurationResponse {
        private int slotDuration;
    }
}
