package com.Booking.module.invoice.repository;

import com.Booking.common.enums.InvoiceStatus;
import com.Booking.module.invoice.entity.Invoice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InvoiceRepository extends MongoRepository<Invoice, String> {

    Optional<Invoice> findByClinicIdAndInvoiceNumberAndDeletedFalse(String clinicId, String invoiceNumber);

    Page<Invoice> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    Page<Invoice> findByClinicIdAndPatientIdAndDeletedFalse(String clinicId, String patientId, Pageable pageable);

    Page<Invoice> findByClinicIdAndStatusAndDeletedFalse(String clinicId, InvoiceStatus status, Pageable pageable);

    Page<Invoice> findByClinicIdAndPatientIdAndStatusAndDeletedFalse(
            String clinicId, String patientId, InvoiceStatus status, Pageable pageable);

    long countByClinicIdAndDeletedFalse(String clinicId);
}