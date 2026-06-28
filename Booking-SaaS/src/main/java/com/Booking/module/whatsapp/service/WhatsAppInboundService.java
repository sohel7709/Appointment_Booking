package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Two-way reply handling (WhatsApp spec Feature #14).
 *
 * <p>When a patient replies on WhatsApp, LeminAi forwards the message to our inbound
 * webhook. This service resolves the sender to a patient, finds their next actionable
 * appointment, and applies the intent: "confirm" → confirm, "cancel" → cancel.
 *
 * <p>Acting via {@link AppointmentService} reuses the normal lifecycle — so confirming
 * here also fires the booking-confirmation WhatsApp message back to the patient, and
 * cancelling fires the cancellation notice, closing the loop without a bespoke reply.
 *
 * <p>Best-effort: any failure is logged and swallowed so a malformed reply never breaks
 * webhook processing.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsAppInboundService {

    private static final Set<String> CONFIRM_WORDS = Set.of("confirm", "confirmed", "yes", "y", "ok", "okay", "1");
    private static final Set<String> CANCEL_WORDS = Set.of("cancel", "cancelled", "no", "n", "stop", "2");

    private static final List<AppointmentStatus> ACTIONABLE =
            List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED);

    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final AppointmentService appointmentService;

    public void handleInbound(String fromPhone, String body) {
        if (fromPhone == null || body == null || body.isBlank()) {
            return;
        }

        Intent intent = parseIntent(body);
        if (intent == Intent.UNKNOWN) {
            log.info("Inbound WhatsApp reply from {} not actionable: '{}'", fromPhone, body.strip());
            return;
        }

        List<Patient> patients = patientRepository.findByMobileInAndDeletedFalse(phoneCandidates(fromPhone));
        if (patients.isEmpty()) {
            log.info("Inbound WhatsApp '{}' from {} — no matching patient", intent, fromPhone);
            return;
        }

        for (Patient patient : patients) {
            Appointment appt = nextActionable(patient);
            if (appt == null) {
                continue;
            }
            try {
                applyIntent(intent, appt);
            } catch (Exception e) {
                log.warn("Failed to apply inbound intent {} to appointment {}: {}",
                        intent, appt.getId(), e.getMessage());
            }
            return; // act on the first patient/appointment match only
        }
        log.info("Inbound WhatsApp '{}' from {} — matched patient(s) but no actionable appointment",
                intent, fromPhone);
    }

    private void applyIntent(Intent intent, Appointment appt) {
        switch (intent) {
            case CONFIRM -> {
                if (appt.getStatus() == AppointmentStatus.PENDING) {
                    appointmentService.confirm(appt.getClinicId(), appt.getId());
                    log.info("Appointment {} confirmed via patient WhatsApp reply", appt.getId());
                } else {
                    log.info("Appointment {} already {}, ignoring confirm reply",
                            appt.getId(), appt.getStatus());
                }
            }
            case CANCEL -> {
                appointmentService.cancel(appt.getClinicId(), appt.getId(), "Cancelled by patient via WhatsApp");
                log.info("Appointment {} cancelled via patient WhatsApp reply", appt.getId());
            }
            default -> { /* unreachable */ }
        }
    }

    private Appointment nextActionable(Patient patient) {
        List<Appointment> appts = appointmentRepository
                .findByClinicIdAndPatientIdAndStatusInAndAppointmentDateGreaterThanEqualAndDeletedFalseOrderByAppointmentDateAscStartTimeAsc(
                        patient.getClinicId(), patient.getId(), ACTIONABLE, LocalDate.now());
        return appts.isEmpty() ? null : appts.get(0);
    }

    private Intent parseIntent(String body) {
        // Use the first word so "yes please" / "cancel it" still resolve.
        String first = body.strip().toLowerCase().split("\\s+")[0].replaceAll("[^a-z0-9]", "");
        if (CONFIRM_WORDS.contains(first)) {
            return Intent.CONFIRM;
        }
        if (CANCEL_WORDS.contains(first)) {
            return Intent.CANCEL;
        }
        return Intent.UNKNOWN;
    }

    /** Candidate stored formats for an inbound number like "919876543210". */
    private Set<String> phoneCandidates(String fromPhone) {
        String digits = fromPhone.replaceAll("[^0-9]", "");
        Set<String> candidates = new LinkedHashSet<>();
        candidates.add(digits);              // 919876543210
        candidates.add("+" + digits);        // +919876543210
        if (digits.length() > 10) {
            String last10 = digits.substring(digits.length() - 10);
            candidates.add(last10);          // 9876543210
        }
        return candidates;
    }

    private enum Intent { CONFIRM, CANCEL, UNKNOWN }
}
