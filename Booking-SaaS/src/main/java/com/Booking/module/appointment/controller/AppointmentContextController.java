package com.Booking.module.appointment.controller;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.dto.CompleteAppointmentRequest;
import com.Booking.module.appointment.dto.RescheduleRequest;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.security.ClinicContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointment Engine (Context)", description = "Appointment APIs — clinicId auto-resolved from JWT")
@SecurityRequirement(name = "BearerAuth")
public class AppointmentContextController {

    private final AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Book a new appointment (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> book(@RequestBody java.util.Map<String, Object> body) {
        String clinicId = resolveClinicId();
        AppointmentRequest request = buildAppointmentRequest(body);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Appointment booked successfully",
                        appointmentService.book(clinicId, request)));
    }

    private AppointmentRequest buildAppointmentRequest(java.util.Map<String, Object> body) {
        return AppointmentRequest.builder()
                .patientId(getString(body, "patientId"))
                .patientName(getString(body, "patientName"))
                .mobile(getString(body, "mobile"))
                .doctorId(getRequired(body, "doctorId"))
                .serviceId(getString(body, "serviceId"))
                .appointmentDate(getLocalDate(body, "appointmentDate", "date"))
                .startTime(getLocalTime(body, "startTime", "time"))
                .endTime(getLocalTime(body, "endTime"))
                .appointmentType(getEnum(body, "appointmentType", com.Booking.common.enums.AppointmentType.class))
                .remarks(getString(body, "remarks"))
                .build();
    }

    private String getRequired(java.util.Map<String, Object> body, String key) {
        Object val = body.get(key);
        if (val == null || val.toString().isBlank()) {
            throw new BadRequestException(key + " is required");
        }
        return val.toString();
    }

    private String getString(java.util.Map<String, Object> body, String key) {
        Object val = body.get(key);
        return val != null ? val.toString() : null;
    }

    private java.time.LocalDate getLocalDate(java.util.Map<String, Object> body, String... keys) {
        for (String key : keys) {
            Object val = body.get(key);
            if (val != null && !val.toString().isBlank()) {
                return java.time.LocalDate.parse(val.toString());
            }
        }
        throw new BadRequestException("appointmentDate is required");
    }

    private java.time.LocalTime getLocalTime(java.util.Map<String, Object> body, String... keys) {
        for (String key : keys) {
            Object val = body.get(key);
            if (val != null && !val.toString().isBlank()) {
                return java.time.LocalTime.parse(val.toString());
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private <E extends Enum<E>> E getEnum(java.util.Map<String, Object> body, String key, Class<E> enumClass) {
        Object val = body.get(key);
        if (val != null && !val.toString().isBlank()) {
            try {
                return Enum.valueOf(enumClass, val.toString().toUpperCase());
            } catch (IllegalArgumentException e) {
                // ignore, use default
            }
        }
        return null;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments (paginated, clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getAll(
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByClinic(clinicId, pageable)));
    }

    @GetMapping("/{appointmentId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Get appointment by ID (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> getById(@PathVariable String appointmentId) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointment retrieved successfully",
                appointmentService.getById(clinicId, appointmentId)));
    }

    @GetMapping("/patients/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by patient (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByPatient(
            @PathVariable String patientId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByPatient(clinicId, patientId, pageable)));
    }

    @GetMapping("/doctors/{doctorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by doctor (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByDoctor(
            @PathVariable String doctorId,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByDoctor(clinicId, doctorId, pageable)));
    }

    @GetMapping("/date/{date}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by date (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByDate(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @PageableDefault(size = 50, sort = "startTime", direction = Sort.Direction.ASC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByDate(clinicId, date, pageable)));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "List appointments by status (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> getByStatus(
            @PathVariable AppointmentStatus status,
            @PageableDefault(size = 20, sort = "appointmentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.getByStatus(clinicId, status, pageable)));
    }

    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Search appointments by patient name (clinicId from JWT)")
    public ResponseEntity<ApiResponse<Page<AppointmentResponse>>> searchByPatientName(
            @RequestParam String query,
            @PageableDefault(size = 20) Pageable pageable) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointments retrieved successfully",
                appointmentService.searchByPatientName(clinicId, query, pageable)));
    }

    @PatchMapping("/{appointmentId}/confirm")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Confirm appointment (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> confirm(@PathVariable String appointmentId) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointment confirmed successfully",
                appointmentService.confirm(clinicId, appointmentId)));
    }

    @PatchMapping("/{appointmentId}/reschedule")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Reschedule appointment (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> reschedule(
            @PathVariable String appointmentId, @Valid @RequestBody RescheduleRequest request) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointment rescheduled successfully",
                appointmentService.reschedule(clinicId, appointmentId, request)));
    }

    @PatchMapping("/{appointmentId}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Cancel appointment (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> cancel(
            @PathVariable String appointmentId, @RequestParam(required = false) String cancellationReason) {
        String clinicId = resolveClinicId();
        return ResponseEntity.ok(ApiResponse.success("Appointment cancelled successfully",
                appointmentService.cancel(clinicId, appointmentId, cancellationReason)));
    }

    @PatchMapping("/{appointmentId}/complete")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST')")
    @Operation(summary = "Complete appointment with diagnosis, treatment, and follow-up (clinicId from JWT)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> complete(
            @PathVariable String appointmentId,
            @Valid @RequestBody(required = false) CompleteAppointmentRequest request) {
        String clinicId = resolveClinicId();
        if (request == null) {
            request = new CompleteAppointmentRequest();
        }
        return ResponseEntity.ok(ApiResponse.success("Appointment completed successfully",
                appointmentService.complete(clinicId, appointmentId, request)));
    }

    private String resolveClinicId() {
        String clinicId = ClinicContext.getClinicId();
        if (clinicId == null || clinicId.isBlank()) {
            throw new BadRequestException("Unable to resolve clinic — ensure you are authenticated with a clinic-scoped account");
        }
        return clinicId;
    }
}