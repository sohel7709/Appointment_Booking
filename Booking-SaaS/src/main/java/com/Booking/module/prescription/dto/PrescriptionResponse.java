package com.Booking.module.prescription.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionResponse {
    private String id;
    private String rxReference;
    private String appointmentId;
    private String clinicId;
    private String patientId;
    private String patientName;
    private String patientMobile;
    private Integer patientAge;
    private String patientGender;
    private String doctorId;
    private String doctorName;
    private String doctorQualification;
    private String doctorRegNumber;
    private LocalDate prescriptionDate;
    private String diagnosis;
    private List<PrescribedMedicineDto> medicines;
    private String advice;
    private LocalDate followUpDate;
    private String pdfUrl;
    private boolean sentViaWhatsApp;
    private LocalDateTime whatsappSentAt;
}
