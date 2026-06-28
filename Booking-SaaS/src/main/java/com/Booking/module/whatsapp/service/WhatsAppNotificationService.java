package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.whatsapp.entity.WhatsAppFollowUp;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import com.Booking.module.whatsapp.entity.WhatsAppTemplate;
import com.Booking.module.whatsapp.repository.WhatsAppFollowUpRepository;
import com.Booking.module.whatsapp.repository.WhatsAppNotificationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

/**
 * The trigger engine (WhatsApp spec §4.3): resolves template + recipient + variables
 * for each lifecycle/scheduled event, performs opt-in and per-type enable checks,
 * persists a {@link WhatsAppNotificationLog} (the queue row), and hands it to the
 * async dispatch worker. Quota is checked later at send time.
 *
 * <p>All public {@code on*}/{@code send*} methods are best-effort and never throw
 * into the caller — notification failures must not break appointment operations.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsAppNotificationService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("hh:mm a");

    private final WhatsAppNotificationLogRepository logRepository;
    private final WhatsAppFollowUpRepository followUpRepository;
    private final WhatsAppTemplateService templateService;
    private final WhatsAppSettingsService settingsService;
    private final WhatsAppDispatchService dispatchService;
    private final PatientRepository patientRepository;
    private final ClinicRepository clinicRepository;

    @Value("${app.public-base-url:https://app.booking-saas.com}")
    private String publicBaseUrl;

    // ─────────────────────────────────────────────────────────────────────────
    // Event-based triggers (called from AppointmentService)
    // ─────────────────────────────────────────────────────────────────────────

    public void onAppointmentConfirmed(Appointment appt) {
        Clinic clinic = clinic(appt.getClinicId());
        enqueue(appt, WhatsAppNotificationType.BOOKING_CONFIRMATION, List.of(
                appt.getPatientName(),
                appt.getDoctorName(),
                clinic != null ? clinic.getName() : "the clinic",
                appt.getAppointmentDate() != null ? appt.getAppointmentDate().format(DATE_FMT) : "",
                appt.getStartTime() != null ? appt.getStartTime().format(TIME_FMT) : ""));
    }

    public void onAppointmentCompleted(Appointment appt) {
        Clinic clinic = clinic(appt.getClinicId());
        String reviewUrl = clinic != null && clinic.getGoogleReviewUrl() != null
                ? clinic.getGoogleReviewUrl() : "";
        enqueue(appt, WhatsAppNotificationType.REVIEW_REQUEST, List.of(
                clinic != null ? clinic.getName() : "our clinic",
                appt.getPatientName(),
                reviewUrl));

        // Schedule follow-up reminders if the doctor set a follow-up window.
        if (appt.getFollowUpDays() != null && appt.getFollowUpDays() > 0
                && appt.getAppointmentDate() != null) {
            LocalDate followUpDate = appt.getAppointmentDate().plusDays(appt.getFollowUpDays());
            followUpRepository.save(WhatsAppFollowUp.builder()
                    .clinicId(appt.getClinicId())
                    .patientId(appt.getPatientId())
                    .appointmentId(appt.getId())
                    .doctorName(appt.getDoctorName())
                    .followUpDate(followUpDate)
                    .build());
            log.info("Scheduled follow-up for appt={} on {}", appt.getId(), followUpDate);
        }
    }

    public void onAppointmentCancelled(Appointment appt) {
        enqueue(appt, WhatsAppNotificationType.CANCELLATION, List.of(
                appt.getPatientName(),
                appt.getDoctorName(),
                appt.getAppointmentDate() != null ? appt.getAppointmentDate().format(DATE_FMT) : "",
                rebookLink(appt.getClinicId())));
    }

    public void onAppointmentRescheduled(Appointment appt) {
        enqueue(appt, WhatsAppNotificationType.RESCHEDULE, List.of(
                appt.getPatientName(),
                appt.getDoctorName(),
                appt.getAppointmentDate() != null ? appt.getAppointmentDate().format(DATE_FMT) : "",
                appt.getStartTime() != null ? appt.getStartTime().format(TIME_FMT) : ""));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Scheduled triggers (called from WhatsAppScheduler)
    // ─────────────────────────────────────────────────────────────────────────

    public void sendAppointmentReminder(Appointment appt) {
        enqueue(appt, WhatsAppNotificationType.APPOINTMENT_REMINDER, List.of(
                appt.getPatientName(),
                appt.getDoctorName(),
                appt.getStartTime() != null ? appt.getStartTime().format(TIME_FMT) : ""));
    }

    public void sendFollowUpT1(WhatsAppFollowUp followUp) {
        Optional<Patient> patient = patientRepository.findByIdAndClinicIdAndDeletedFalse(
                followUp.getPatientId(), followUp.getClinicId());
        enqueueRaw(followUp.getClinicId(), patient.orElse(null), followUp.getAppointmentId(),
                WhatsAppNotificationType.FOLLOWUP_T1, List.of(
                        patient.map(Patient::getName).orElse("there"),
                        followUp.getDoctorName()));
    }

    public void sendFollowUpToday(WhatsAppFollowUp followUp) {
        Optional<Patient> patient = patientRepository.findByIdAndClinicIdAndDeletedFalse(
                followUp.getPatientId(), followUp.getClinicId());
        enqueueRaw(followUp.getClinicId(), patient.orElse(null), followUp.getAppointmentId(),
                WhatsAppNotificationType.FOLLOWUP_TODAY, List.of(
                        patient.map(Patient::getName).orElse("there"),
                        followUp.getDoctorName(),
                        rebookLink(followUp.getClinicId())));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Manual resend (WhatsApp spec Feature #9)
    // ─────────────────────────────────────────────────────────────────────────

    public WhatsAppNotificationLog resend(String logId) {
        WhatsAppNotificationLog original = logRepository.findById(logId)
                .orElseThrow(() -> new IllegalArgumentException("Notification log not found: " + logId));
        original.setStatus(WhatsAppDeliveryStatus.QUEUED);
        original.setFailureReason(null);
        original.setNextRetryAt(null);
        WhatsAppNotificationLog saved = logRepository.save(original);
        dispatchService.dispatchAsync(saved.getId());
        return saved;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Prescription delivery (Feature #9)
    // ─────────────────────────────────────────────────────────────────────────

    public void onPrescriptionReady(com.Booking.module.prescription.entity.Prescription rx, String pdfDownloadUrl) {
        try {
            Patient patient = rx.getPatientId() == null ? null
                    : patientRepository.findByIdAndClinicIdAndDeletedFalse(rx.getPatientId(), rx.getClinicId())
                    .orElse(null);
            Clinic clinic = clinic(rx.getClinicId());
            String clinicName = clinic != null ? clinic.getName() : "your clinic";
            String link = pdfDownloadUrl != null ? pdfDownloadUrl : publicBaseUrl;
            enqueueRaw(rx.getClinicId(), patient, rx.getAppointmentId(),
                    WhatsAppNotificationType.PRESCRIPTION_READY,
                    List.of(rx.getPatientName() != null ? rx.getPatientName() : "there", clinicName, link));
        } catch (Exception e) {
            log.error("Failed to enqueue PRESCRIPTION_READY for prescription {}: {}", rx.getRxReference(), e.getMessage(), e);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Internals
    // ─────────────────────────────────────────────────────────────────────────

    private void enqueue(Appointment appt, WhatsAppNotificationType type, List<String> variables) {
        Patient patient = appt.getPatientId() == null ? null
                : patientRepository.findByIdAndClinicIdAndDeletedFalse(appt.getPatientId(), appt.getClinicId())
                .orElse(null);
        enqueueRaw(appt.getClinicId(), patient, appt.getId(), type, variables);
    }

    private void enqueueRaw(String clinicId, Patient patient, String appointmentId,
                            WhatsAppNotificationType type, List<String> variables) {
        try {
            // Per-clinic type toggle (default-on).
            if (!settingsService.isEnabled(clinicId, type)) {
                log.debug("Skipping {} for clinic={} — type disabled", type, clinicId);
                return;
            }

            Optional<WhatsAppTemplate> template = templateService.getActiveTemplate(type);
            if (template.isEmpty()) {
                log.warn("No active WhatsApp template for type={} — skipping", type);
                return;
            }

            WhatsAppNotificationLog.WhatsAppNotificationLogBuilder logBuilder = WhatsAppNotificationLog.builder()
                    .clinicId(clinicId)
                    .patientId(patient != null ? patient.getId() : null)
                    .appointmentId(appointmentId)
                    .type(type)
                    .providerTemplateId(template.get().getProviderTemplateId())
                    .variables(variables);

            // Opt-in / phone gating → SKIPPED audit trail rather than silent drop.
            if (patient == null || patient.getMobile() == null || patient.getMobile().isBlank()) {
                logRepository.save(logBuilder
                        .status(WhatsAppDeliveryStatus.SKIPPED)
                        .failureReason("No patient phone on record")
                        .build());
                return;
            }
            if (!patient.isWhatsappOptIn()) {
                logRepository.save(logBuilder
                        .recipientPhone(patient.getMobile())
                        .status(WhatsAppDeliveryStatus.SKIPPED)
                        .failureReason("Patient has not opted in to WhatsApp")
                        .build());
                return;
            }

            WhatsAppNotificationLog saved = logRepository.save(logBuilder
                    .recipientPhone(patient.getMobile())
                    .status(WhatsAppDeliveryStatus.QUEUED)
                    .build());
            dispatchService.dispatchAsync(saved.getId());
        } catch (Exception e) {
            // Never let a notification failure break the appointment operation.
            log.error("Failed to enqueue WhatsApp {} for clinic={}: {}", type, clinicId, e.getMessage(), e);
        }
    }

    private Clinic clinic(String clinicId) {
        return clinicRepository.findById(clinicId).orElse(null);
    }

    private String rebookLink(String clinicId) {
        Clinic clinic = clinic(clinicId);
        if (clinic == null || clinic.getSlug() == null) {
            return publicBaseUrl;
        }
        return publicBaseUrl + "/book/" + clinic.getSlug();
    }
}
