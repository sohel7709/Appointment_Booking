package com.Booking.module.prescription.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.prescription.dto.PrescriptionRequest;
import com.Booking.module.prescription.dto.PrescriptionResponse;
import com.Booking.module.prescription.entity.Prescription;
import com.Booking.module.prescription.mapper.PrescriptionMapper;
import com.Booking.module.prescription.repository.PrescriptionRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.module.whatsapp.service.WhatsAppNotificationService;
import com.Booking.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final AppointmentRepository  appointmentRepository;
    private final PatientRepository      patientRepository;
    private final UserRepository         userRepository;
    private final ClinicRepository       clinicRepository;
    private final PrescriptionMapper     prescriptionMapper;
    private final PdfGenerationService   pdfGenerationService;
    private final WhatsAppNotificationService whatsAppNotificationService;

    public PrescriptionResponse create(String appointmentId, PrescriptionRequest req) {
        String clinicId = SecurityUtils.getCurrentClinicId();

        Appointment appt = appointmentRepository.findById(appointmentId)
                .filter(a -> clinicId.equals(a.getClinicId()))
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found: " + appointmentId));

        if (appt.getStatus() != AppointmentStatus.CONFIRMED)
            throw new BadRequestException("Only CONFIRMED appointments can be prescribed. Current status: " + appt.getStatus());

        if (prescriptionRepository.existsByAppointmentId(appointmentId))
            throw new BadRequestException("Prescription already exists for appointment: " + appointmentId);

        Patient patient = patientRepository.findById(appt.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));

        User doctor = userRepository.findById(appt.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));

        LocalDate followUpDate = req.getFollowUpDays() != null
                ? LocalDate.now().plusDays(req.getFollowUpDays()) : null;

        String rxRef = "RX-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"))
                + "-" + appointmentId.substring(Math.max(0, appointmentId.length() - 6)).toUpperCase();

        Prescription prescription = Prescription.builder()
                .clinicId(clinicId)
                .appointmentId(appointmentId)
                .patientId(patient.getId())
                .doctorId(doctor.getId())
                .doctorName(doctor.getFullName())
                .patientName(patient.getName())
                .patientMobile(patient.getMobile())
                .patientAge(computeAge(patient.getDob()))
                .patientGender(patient.getGender() != null ? patient.getGender().name() : null)
                .prescriptionDate(LocalDate.now())
                .diagnosis(req.getDiagnosis())
                .medicines(prescriptionMapper.toEntityList(req.getMedicines()))
                .advice(req.getAdvice())
                .followUpDate(followUpDate)
                .rxReference(rxRef)
                .build();

        Prescription saved = prescriptionRepository.save(prescription);

        // Complete the appointment
        appt.setStatus(AppointmentStatus.COMPLETED);
        appt.setDiagnosis(req.getDiagnosis());
        appt.setTreatment(req.getTreatment());
        appt.setFollowUpDays(req.getFollowUpDays());
        appointmentRepository.save(appt);

        // Async: generate PDF + send WhatsApp
        generateAndNotifyAsync(saved, clinicId, patient);

        return prescriptionMapper.toResponse(saved);
    }

    public PrescriptionResponse getByAppointment(String appointmentId) {
        String clinicId = SecurityUtils.getCurrentClinicId();
        Prescription rx = prescriptionRepository.findByAppointmentId(appointmentId)
                .filter(p -> clinicId.equals(p.getClinicId()))
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found for appointment: " + appointmentId));
        return prescriptionMapper.toResponse(rx);
    }

    public PrescriptionResponse getById(String prescriptionId) {
        String clinicId = SecurityUtils.getCurrentClinicId();
        Prescription rx = prescriptionRepository.findById(prescriptionId)
                .filter(p -> clinicId.equals(p.getClinicId()))
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + prescriptionId));
        return prescriptionMapper.toResponse(rx);
    }

    public Page<PrescriptionResponse> getByPatient(String patientId, Pageable pageable) {
        String clinicId = SecurityUtils.getCurrentClinicId();
        return prescriptionRepository
                .findByClinicIdAndPatientIdOrderByPrescriptionDateDesc(clinicId, patientId, pageable)
                .map(prescriptionMapper::toResponse);
    }

    public byte[] getPdf(String prescriptionId) {
        String clinicId = SecurityUtils.getCurrentClinicId();
        Prescription rx = prescriptionRepository.findById(prescriptionId)
                .filter(p -> clinicId.equals(p.getClinicId()))
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + prescriptionId));
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic not found"));
        return pdfGenerationService.generate(rx, clinic);
    }

    @Async
    protected void generateAndNotifyAsync(Prescription rx, String clinicId, Patient patient) {
        try {
            Clinic clinic = clinicRepository.findById(clinicId).orElse(null);
            if (clinic == null) return;

            pdfGenerationService.generate(rx, clinic);
            log.info("PDF generated for prescription {}", rx.getRxReference());

            if (patient.isWhatsappOptIn()) {
                whatsAppNotificationService.onPrescriptionReady(rx, null);
            }
        } catch (Exception e) {
            log.error("Async PDF/WhatsApp failed for prescription {}: {}", rx.getRxReference(), e.getMessage());
        }
    }

    private Integer computeAge(LocalDate dob) {
        if (dob == null) return null;
        return Period.between(dob, LocalDate.now()).getYears();
    }
}
