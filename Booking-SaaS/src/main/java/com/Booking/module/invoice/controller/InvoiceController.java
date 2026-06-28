package com.Booking.module.invoice.controller;

import com.Booking.common.enums.InvoiceStatus;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.invoice.dto.InvoiceRequest;
import com.Booking.module.invoice.dto.InvoiceResponse;
import com.Booking.module.invoice.service.InvoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/invoices")
@RequiredArgsConstructor
@Tag(name = "Invoices", description = "Invoice and payment management APIs")
@SecurityRequirement(name = "BearerAuth")
public class InvoiceController {

    private final InvoiceService invoiceService;

    @Operation(summary = "Create a new draft invoice")
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> create(@Valid @RequestBody InvoiceRequest request) {
        InvoiceResponse response = invoiceService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Invoice created successfully", response));
    }

    @Operation(summary = "Get invoice by ID")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> getById(@PathVariable String id) {
        InvoiceResponse response = invoiceService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok("Invoice retrieved successfully", response));
    }

    @Operation(summary = "List invoices by clinic (paginated)")
    @GetMapping("/clinic/{clinicId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<InvoiceResponse>>> getByClinic(
            @PathVariable String clinicId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<InvoiceResponse> response = invoiceService.getByClinic(clinicId, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Invoices retrieved successfully", response));
    }

    @Operation(summary = "List invoices by patient")
    @GetMapping("/clinic/{clinicId}/patient/{patientId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<InvoiceResponse>>> getByPatient(
            @PathVariable String clinicId,
            @PathVariable String patientId,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<InvoiceResponse> response = invoiceService.getByPatient(clinicId, patientId, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Invoices retrieved successfully", response));
    }

    @Operation(summary = "List invoices by status")
    @GetMapping("/clinic/{clinicId}/status/{status}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Page<InvoiceResponse>>> getByStatus(
            @PathVariable String clinicId,
            @PathVariable InvoiceStatus status,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<InvoiceResponse> response = invoiceService.getByStatus(clinicId, status, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Invoices retrieved successfully", response));
    }

    @Operation(summary = "Update a draft invoice")
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> update(
            @PathVariable String id,
            @Valid @RequestBody InvoiceRequest request) {
        InvoiceResponse response = invoiceService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Invoice updated successfully", response));
    }

    @Operation(summary = "Issue a draft invoice (changes status from DRAFT to ISSUED)")
    @PatchMapping("/{id}/issue")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> issue(@PathVariable String id) {
        InvoiceResponse response = invoiceService.issueInvoice(id);
        return ResponseEntity.ok(ApiResponse.ok("Invoice issued successfully", response));
    }

    @Operation(summary = "Record a payment against an invoice")
    @PatchMapping("/{id}/payment")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> recordPayment(
            @PathVariable String id,
            @RequestBody Map<String, Object> paymentData) {
        BigDecimal amount = new BigDecimal(paymentData.get("amount").toString());
        String method = (String) paymentData.getOrDefault("paymentMethod", "CASH");
        String reference = (String) paymentData.getOrDefault("paymentReference", null);
        InvoiceResponse response = invoiceService.recordPayment(id, amount, method, reference);
        return ResponseEntity.ok(ApiResponse.ok("Payment recorded successfully", response));
    }

    @Operation(summary = "Cancel an invoice")
    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<InvoiceResponse>> cancel(@PathVariable String id) {
        InvoiceResponse response = invoiceService.cancel(id);
        return ResponseEntity.ok(ApiResponse.ok("Invoice cancelled successfully", response));
    }

    @Operation(summary = "Soft-delete an invoice")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'CLINIC_ADMIN', 'RECEPTIONIST')")
    public ResponseEntity<ApiResponse<Void>> softDelete(@PathVariable String id) {
        invoiceService.softDelete(id);
        return ResponseEntity.ok(ApiResponse.ok("Invoice deleted successfully"));
    }
}