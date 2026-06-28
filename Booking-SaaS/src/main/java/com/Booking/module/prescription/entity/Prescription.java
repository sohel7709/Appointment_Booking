package com.Booking.module.prescription.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "prescriptions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndexes({
        @CompoundIndex(name = "idx_clinic_patient", def = "{'clinicId': 1, 'patientId': 1}"),
        @CompoundIndex(name = "idx_clinic_doctor",  def = "{'clinicId': 1, 'doctorId': 1}")
})
public class Prescription extends Auditable {

    @Id
    private String id;

    @Indexed
    private String clinicId;

    @Indexed(unique = true)
    private String appointmentId;

    @Indexed
    private String patientId;
    private String doctorId;

    // Denormalized for PDF generation
    private String doctorName;
    private String doctorQualification;
    private String doctorRegNumber;
    private String patientName;
    private String patientMobile;
    private Integer patientAge;
    private String patientGender;

    private LocalDate prescriptionDate;
    private String diagnosis;
    private List<PrescribedMedicine> medicines;
    private String advice;
    private LocalDate followUpDate;

    // Human-readable reference e.g. RX-20260628-A1B2C3
    private String rxReference;

    // Delivery
    private String pdfUrl;
    private boolean sentViaWhatsApp;
    private LocalDateTime whatsappSentAt;
}
