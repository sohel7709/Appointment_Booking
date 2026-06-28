package com.Booking.module.invoice.dto;

import com.Booking.common.enums.InvoiceStatus;
import com.Booking.module.invoice.entity.Invoice;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class InvoiceResponse {

    private String id;
    private String clinicId;
    private String invoiceNumber;
    private String patientId;
    private String patientName;
    private String appointmentId;
    private InvoiceStatus status;
    private List<Invoice.InvoiceLineItem> lineItems;
    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;
    private BigDecimal amountPaid;
    private BigDecimal balanceDue;
    private String paymentMethod;
    private String paymentReference;
    private LocalDate issueDate;
    private LocalDate dueDate;
    private LocalDateTime paidAt;
    private String notes;
    private String termsAndConditions;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}