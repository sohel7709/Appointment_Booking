package com.Booking.module.prescription.controller;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.module.prescription.dto.PrescriptionRequest;
import com.Booking.module.prescription.dto.PrescriptionResponse;
import com.Booking.module.prescription.service.PrescriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@Tag(name = "Prescriptions", description = "Digital prescription creation and retrieval")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    @PostMapping("/appointments/{appointmentId}/prescription")
    @Operation(summary = "Create prescription and complete appointment")
    public ResponseEntity<PrescriptionResponse> create(
            @PathVariable String appointmentId,
            @Valid @RequestBody PrescriptionRequest req) {
        return ResponseEntity.ok(prescriptionService.create(appointmentId, req));
    }

    @GetMapping("/appointments/{appointmentId}/prescription")
    @Operation(summary = "Get prescription for an appointment")
    public ResponseEntity<PrescriptionResponse> getByAppointment(@PathVariable String appointmentId) {
        return ResponseEntity.ok(prescriptionService.getByAppointment(appointmentId));
    }

    @GetMapping("/prescriptions/{id}")
    @Operation(summary = "Get prescription by ID")
    public ResponseEntity<PrescriptionResponse> getById(@PathVariable String id) {
        return ResponseEntity.ok(prescriptionService.getById(id));
    }

    @GetMapping("/patients/{patientId}/prescriptions")
    @Operation(summary = "Get all prescriptions for a patient (paginated)")
    public ResponseEntity<PaginatedResponse<PrescriptionResponse>> getByPatient(
            @PathVariable String patientId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        var result = prescriptionService.getByPatient(patientId,
                PageRequest.of(page, size, Sort.by("prescriptionDate").descending()));
        return ResponseEntity.ok(PaginatedResponse.<PrescriptionResponse>builder()
                .data(result.getContent())
                .pagination(PaginatedResponse.PaginationDetails.builder()
                        .page(result.getNumber())
                        .limit(result.getSize())
                        .total(result.getTotalElements())
                        .totalPages(result.getTotalPages())
                        .hasNextPage(result.hasNext())
                        .hasPrevPage(result.hasPrevious())
                        .build())
                .build());
    }

    @GetMapping("/prescriptions/{id}/pdf")
    @Operation(summary = "Download prescription as PDF")
    public ResponseEntity<byte[]> getPdf(@PathVariable String id) {
        byte[] pdf = prescriptionService.getPdf(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"prescription-" + id + ".pdf\"")
                .body(pdf);
    }
}
