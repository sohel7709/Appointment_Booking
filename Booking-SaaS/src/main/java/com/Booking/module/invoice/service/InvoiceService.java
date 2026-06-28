package com.Booking.module.invoice.service;

import com.Booking.common.enums.InvoiceStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.invoice.dto.InvoiceRequest;
import com.Booking.module.invoice.dto.InvoiceResponse;
import com.Booking.module.invoice.entity.Invoice;
import com.Booking.module.invoice.mapper.InvoiceMapper;
import com.Booking.module.invoice.repository.InvoiceRepository;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceMapper invoiceMapper;
    private final PatientRepository patientRepository;

    @Transactional
    public InvoiceResponse create(InvoiceRequest request) {
        Patient patient = patientRepository.findById(request.getPatientId())
                .filter(p -> !p.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", request.getPatientId()));

        Invoice invoice = Invoice.builder()
                .clinicId(request.getClinicId())
                .patientId(request.getPatientId())
                .patientName(patient.getName())
                .appointmentId(request.getAppointmentId())
                .status(InvoiceStatus.DRAFT)
                .lineItems(request.getLineItems())
                .issueDate(request.getIssueDate() != null ? request.getIssueDate() : LocalDate.now())
                .dueDate(request.getDueDate())
                .notes(request.getNotes())
                .termsAndConditions(request.getTermsAndConditions())
                .build();

        calculateTotals(invoice, request.getDiscountAmount(), request.getTaxAmount());
        invoice.setInvoiceNumber(generateInvoiceNumber(request.getClinicId()));

        Invoice saved = invoiceRepository.save(invoice);
        log.info("Created invoice: id={}, number={}, patient={}, total={}",
                saved.getId(), saved.getInvoiceNumber(), saved.getPatientName(), saved.getTotalAmount());
        return invoiceMapper.toResponse(saved);
    }

    public InvoiceResponse getById(String id) {
        Invoice invoice = findByIdOrThrow(id);
        return invoiceMapper.toResponse(invoice);
    }

    public Page<InvoiceResponse> getByClinic(String clinicId, Pageable pageable) {
        return invoiceRepository.findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(invoiceMapper::toResponse);
    }

    public Page<InvoiceResponse> getByPatient(String clinicId, String patientId, Pageable pageable) {
        return invoiceRepository.findByClinicIdAndPatientIdAndDeletedFalse(clinicId, patientId, pageable)
                .map(invoiceMapper::toResponse);
    }

    public Page<InvoiceResponse> getByStatus(String clinicId, InvoiceStatus status, Pageable pageable) {
        return invoiceRepository.findByClinicIdAndStatusAndDeletedFalse(clinicId, status, pageable)
                .map(invoiceMapper::toResponse);
    }

    @Transactional
    public InvoiceResponse issueInvoice(String id) {
        Invoice invoice = findByIdOrThrow(id);
        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT invoices can be issued. Current status: " + invoice.getStatus());
        }
        invoice.setStatus(InvoiceStatus.ISSUED);
        invoice.setIssueDate(LocalDate.now());
        Invoice updated = invoiceRepository.save(invoice);
        log.info("Issued invoice: id={}, number={}", updated.getId(), updated.getInvoiceNumber());
        return invoiceMapper.toResponse(updated);
    }

    @Transactional
    public InvoiceResponse recordPayment(String id, BigDecimal amount, String method, String reference) {
        Invoice invoice = findByIdOrThrow(id);
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment amount must be positive");
        }

        BigDecimal newAmountPaid = invoice.getAmountPaid().add(amount);
        invoice.setAmountPaid(newAmountPaid);
        invoice.setBalanceDue(invoice.getTotalAmount().subtract(newAmountPaid));

        if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0) {
            invoice.setStatus(InvoiceStatus.PAID);
            invoice.setPaidAt(LocalDateTime.now());
            invoice.setBalanceDue(BigDecimal.ZERO);
        } else if (invoice.getStatus() != InvoiceStatus.PARTIALLY_PAID) {
            invoice.setStatus(InvoiceStatus.PARTIALLY_PAID);
        }

        invoice.setPaymentMethod(method);
        invoice.setPaymentReference(reference);

        Invoice updated = invoiceRepository.save(invoice);
        log.info("Recorded payment on invoice: id={}, amount={}, balanceDue={}",
                updated.getId(), amount, updated.getBalanceDue());
        return invoiceMapper.toResponse(updated);
    }

    @Transactional
    public InvoiceResponse update(String id, InvoiceRequest request) {
        Invoice invoice = findByIdOrThrow(id);
        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT invoices can be updated. Current status: " + invoice.getStatus());
        }

        invoice.setLineItems(request.getLineItems());
        invoice.setNotes(request.getNotes());
        invoice.setTermsAndConditions(request.getTermsAndConditions());
        invoice.setAppointmentId(request.getAppointmentId());

        calculateTotals(invoice, request.getDiscountAmount(), request.getTaxAmount());

        Invoice updated = invoiceRepository.save(invoice);
        log.info("Updated invoice: id={}", updated.getId());
        return invoiceMapper.toResponse(updated);
    }

    @Transactional
    public InvoiceResponse cancel(String id) {
        Invoice invoice = findByIdOrThrow(id);
        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new BadRequestException("Cannot cancel a fully paid invoice");
        }
        invoice.setStatus(InvoiceStatus.CANCELLED);
        Invoice updated = invoiceRepository.save(invoice);
        log.info("Cancelled invoice: id={}, number={}", updated.getId(), updated.getInvoiceNumber());
        return invoiceMapper.toResponse(updated);
    }

    @Transactional
    public void softDelete(String id) {
        Invoice invoice = findByIdOrThrow(id);
        invoice.setDeleted(true);
        invoice.setDeletedAt(LocalDateTime.now());
        invoiceRepository.save(invoice);
        log.info("Soft-deleted invoice: id={}, number={}", invoice.getId(), invoice.getInvoiceNumber());
    }

    // ──────────────────── Helpers ────────────────────

    private Invoice findByIdOrThrow(String id) {
        return invoiceRepository.findById(id)
                .filter(i -> !i.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", id));
    }

    private void calculateTotals(Invoice invoice, BigDecimal discountAmount, BigDecimal taxAmount) {
        BigDecimal subtotal = invoice.getLineItems().stream()
                .map(item -> {
                    BigDecimal total = item.getUnitPrice()
                            .multiply(BigDecimal.valueOf(item.getQuantity()));
                    item.setTotalPrice(total);
                    return total;
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        invoice.setSubtotal(subtotal);

        BigDecimal disc = discountAmount != null ? discountAmount : BigDecimal.ZERO;
        BigDecimal tax = taxAmount != null ? taxAmount : BigDecimal.ZERO;

        invoice.setDiscountAmount(disc);
        invoice.setTaxAmount(tax);

        BigDecimal total = subtotal.subtract(disc).add(tax);
        invoice.setTotalAmount(total);

        invoice.setAmountPaid(BigDecimal.ZERO);
        invoice.setBalanceDue(total);
    }

    private String generateInvoiceNumber(String clinicId) {
        long count = invoiceRepository.countByClinicIdAndDeletedFalse(clinicId) + 1;
        String suffix = clinicId.length() >= 4 ? clinicId.substring(0, 4).toUpperCase() : clinicId.toUpperCase();
        return String.format("INV-%s-%05d", suffix, count);
    }
}