package com.Booking.module.invoice.dto;

import com.Booking.module.invoice.entity.Invoice;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceRequest {

    @NotBlank(message = "Clinic ID is required")
    private String clinicId;

    @NotBlank(message = "Patient ID is required")
    private String patientId;

    private String appointmentId;

    @NotNull(message = "Line items are required")
    private List<Invoice.InvoiceLineItem> lineItems;

    @PositiveOrZero
    private BigDecimal discountAmount;

    @PositiveOrZero
    private BigDecimal taxAmount;

    private LocalDate issueDate;
    private LocalDate dueDate;
    private String notes;
    private String termsAndConditions;
}