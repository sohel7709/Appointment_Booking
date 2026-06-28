package com.Booking.module.publicbooking.controller;

import com.Booking.common.response.ApiResponse;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.publicbooking.dto.PublicAppointmentBookingRequest;
import com.Booking.module.publicbooking.dto.PublicBookingResponse;
import com.Booking.module.publicbooking.dto.PublicClinicResponse;
import com.Booking.module.publicbooking.dto.PublicServiceResponse;
import com.Booking.module.publicbooking.service.PublicBookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/public")
@RequiredArgsConstructor
@Tag(name = "Public Booking", description = "Unauthenticated public appointment booking APIs")
public class PublicBookingController {

    private final PublicBookingService publicBookingService;

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/organizations/{slug}
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Get public organization (clinic) profile by slug",
               description = "Returns clinic info, doctors, services, and working hours.")
    @GetMapping("/organizations/{slug}")
    public ResponseEntity<ApiResponse<PublicClinicResponse>> getOrganization(
            @Parameter(description = "Unique clinic slug", example = "smile-dental")
            @PathVariable String slug) {
        PublicClinicResponse response = publicBookingService.getClinicBySlug(slug);
        return ResponseEntity.ok(ApiResponse.ok("Organization retrieved successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/clinics/{slug}
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Get public clinic profile by slug (legacy)")
    @GetMapping("/clinics/{slug}")
    public ResponseEntity<ApiResponse<PublicClinicResponse>> getClinicBySlug(
            @Parameter(description = "Unique clinic slug", example = "smile-dental")
            @PathVariable String slug) {
        PublicClinicResponse response = publicBookingService.getClinicBySlug(slug);
        return ResponseEntity.ok(ApiResponse.ok("Clinic retrieved successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/clinics/{slug}/services
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Get active services by clinic slug")
    @GetMapping("/clinics/{slug}/services")
    public ResponseEntity<ApiResponse<List<PublicServiceResponse>>> getServicesByClinic(
            @PathVariable String slug) {
        List<PublicServiceResponse> response = publicBookingService.getServicesByClinicSlug(slug);
        return ResponseEntity.ok(ApiResponse.ok("Services retrieved successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/clinics/{slug}/slots
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Get available slots for a doctor on a given date")
    @GetMapping("/clinics/{slug}/slots")
    public ResponseEntity<ApiResponse<List<TimeSlotResponse>>> getAvailableSlots(
            @PathVariable String slug,
            @RequestParam String doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<TimeSlotResponse> response = publicBookingService.getAvailableSlots(slug, doctorId, date);
        return ResponseEntity.ok(ApiResponse.ok("Available slots retrieved successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/doctors/{doctorId}/slots
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Get available slots for a doctor",
               description = "Resolves clinic from the doctor record automatically. Requires date as query parameter.")
    @GetMapping("/doctors/{doctorId}/slots")
    public ResponseEntity<ApiResponse<List<TimeSlotResponse>>> getDoctorSlots(
            @Parameter(description = "Doctor ID", required = true)
            @PathVariable String doctorId,
            @Parameter(description = "Date (yyyy-MM-dd)", required = true)
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<TimeSlotResponse> response = publicBookingService.getDoctorSlots(doctorId, date);
        return ResponseEntity.ok(ApiResponse.ok("Available slots retrieved successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /public/appointments
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Book an appointment publicly",
               description = "Resolves patient by clinicSlug + mobile. " +
                             "Creates a new patient if none exists with the given mobile. " +
                             "Slot is specified as a start time string (HH:mm) — " +
                             "end time is calculated from service duration.")
    @PostMapping("/appointments")
    public ResponseEntity<ApiResponse<PublicBookingResponse>> bookAppointment(
            @Valid @RequestBody PublicAppointmentBookingRequest request) {
        // clinicSlug is inside the request body
        PublicBookingResponse response = publicBookingService.bookAppointment(
                request.getClinicSlug(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Appointment booked successfully", response));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Legacy: POST /public/clinics/{slug}/appointments
    // ─────────────────────────────────────────────────────────────────────────

    @Operation(summary = "Book an appointment publicly (by clinic slug in path)")
    @PostMapping("/clinics/{slug}/appointments")
    public ResponseEntity<ApiResponse<PublicBookingResponse>> bookAppointmentBySlug(
            @PathVariable String slug,
            @Valid @RequestBody PublicAppointmentBookingRequest request) {
        request.setClinicSlug(slug);
        PublicBookingResponse response = publicBookingService.bookAppointment(slug, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Appointment booked successfully", response));
    }
}