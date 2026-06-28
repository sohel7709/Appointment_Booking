package com.Booking.module.invoice.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.InvoiceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * MongoDB document representing an invoice for patient treatments.
 * Multi-tenant: clinicId is mandatory.
 */
@Document(collection = "invoices")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Invoice extends Auditable {

    @Id
    private String id;

    @Indexed
    private String clinicId;

    @Indexed
    private String invoiceNumber;  // auto-generated, unique per clinic

    private String patientId;
    private String patientName;    // denormalized

    private String appointmentId;  // optional link to an appointment

    @Builder.Default
    private InvoiceStatus status = InvoiceStatus.DRAFT;

    private List<InvoiceLineItem> lineItems;

    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;

    private BigDecimal amountPaid;

    @Builder.Default
    private BigDecimal balanceDue = BigDecimal.ZERO;

    private String paymentMethod;
    private String paymentReference;

    private LocalDate issueDate;
    private LocalDate dueDate;
    private LocalDateTime paidAt;

    private String notes;
    private String termsAndConditions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InvoiceLineItem {
        private String treatmentId;
        private String treatmentName;
        private String toothNumber;
        private int quantity;
        private BigDecimal unitPrice;
        private BigDecimal totalPrice;
        private String description;
    }
}