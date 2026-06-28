package com.Booking.module.appointment.service;

import com.Booking.config.websocket.WebSocketService;
import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.admin.service.AuditLogService;
import com.Booking.module.whatsapp.service.WhatsAppNotificationService;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.dto.CompleteAppointmentRequest;
import com.Booking.module.appointment.dto.RescheduleRequest;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.mapper.AppointmentMapper;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.service.SlotService;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.service.repository.ServiceRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.LocalDate;

/**
 * Business logic for the Appointment Engine.
 *
 * <p>Key features:
 * <ul>
 *   <li><b>Book</b> — validates slot availability via {@link SlotService}, saves with PENDING status</li>
 *   <li><b>Confirm</b> — PENDING → CONFIRMED</li>
 *   <li><b>Reschedule</b> — re-validates the new slot, updates date/time</li>
 *   <li><b>Cancel</b> — status → CANCELLED, captures cancellation reason</li>
 *   <li><b>Complete</b> — status → COMPLETED</li>
 *   <li><b>Double-booking prevention</b> — every create and reschedule calls
 *       {@link SlotService#isSlotAvailable} before persisting</li>
 * </ul>
 *
 * <p>All operations are multi-tenant: the {@code clinicId} path variable is treated as the
 * authoritative tenant discriminator.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentMapper     appointmentMapper;
    private final PatientRepository     patientRepository;
    private final UserRepository        userRepository;
    private final ServiceRepository     serviceRepository;
    private final SlotService           slotService;
    private final WebSocketService      webSocketService;
    private final AuditLogService       auditLogService;
    private final ClinicRepository      clinicRepository;
    private final WhatsAppNotificationService whatsAppNotificationService;

    // ─────────────────────────────────────────────────────────────────────────
    // Book
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Books a new appointment for a clinic.
     *
     * <p>Validation flow:
     * <ol>
     *   <li>Resolve and validate Patient, Doctor (User), and Service exist and are not deleted</li>
     *   <li>Check slot availability via {@link SlotService#isSlotAvailable} — prevents double booking</li>
     *   <li>Set denormalized names, compute durationMinutes, default status = PENDING</li>
     *   <li>Persist</li>
     * </ol>
     *
     * @param clinicId the tenant scope
     * @param request  validated booking request
     * @return the persisted appointment as a response DTO
     * @throws BadRequestException       if the slot is already taken
     * @throws ResourceNotFoundException if any referenced entity is missing or deleted
     */
    @Transactional
    public AppointmentResponse book(String clinicId, AppointmentRequest request) {
        // ── 1. Resolve patient (find by id, or find-or-create by mobile) ─────
        Patient patient = resolvePatient(clinicId, request);

        // BUG-002 fix: verify doctor belongs to THIS clinic (prevents cross-clinic booking)
        User doctor = userRepository
                .findByIdAndClinicIdAndDeletedFalse(request.getDoctorId(), clinicId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Doctor not found or does not belong to this clinic: " + request.getDoctorId()));

        com.Booking.module.service.entity.Service service = null;
        if (request.getServiceId() != null && !request.getServiceId().isBlank()) {
            service = serviceRepository
                    .findByIdAndClinicIdAndDeletedFalse(request.getServiceId(), clinicId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Service not found with id: " + request.getServiceId()));
        }

        // ── 2. Validate time window ──────────────────────────────────────────
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new BadRequestException("endTime must be after startTime");
        }

        // ── 3. Double-booking prevention (pre-check) ──────────────────────────
        if (!slotService.isSlotAvailable(clinicId, doctor.getId(),
                request.getAppointmentDate(), request.getStartTime(), request.getEndTime())) {
            throw new BadRequestException("Selected slot is no longer available — please choose another time");
        }

        // ── 4. Build entity ──────────────────────────────────────────────────
        Appointment appointment = appointmentMapper.toEntity(request);
        appointment.setClinicId(clinicId);
        appointment.setPatientName(patient.getName());
        appointment.setDoctorName(doctor.getFullName());
        appointment.setServiceName(service != null ? service.getName() : "General");
        // Bookings are auto-confirmed so the patient gets an immediate WhatsApp confirmation.
        appointment.setStatus(AppointmentStatus.CONFIRMED);

        long durationMinutes = Duration.between(request.getStartTime(), request.getEndTime()).toMinutes();
        appointment.setDurationMinutes((int) durationMinutes);

        Appointment saved = appointmentRepository.save(appointment);

        // ── Post-save race guard ─────────────────────────────────────────────
        // Between the pre-check and save above another thread could have also saved
        // an appointment for the same slot. Re-verify now that the save is persisted.
        // savedId is a separate effectively-final variable so it can be used inside
        // the lambda — `saved` itself is reassigned below when we set the booking ref.
        final String savedId = saved.getId();
        long conflictCount = appointmentRepository
                .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                        clinicId, doctor.getId(), request.getAppointmentDate(), AppointmentStatus.CANCELLED)
                .stream()
                .filter(a -> !a.getId().equals(savedId)
                        && slotService.overlaps(request.getStartTime(), request.getEndTime(),
                                a.getStartTime(), a.getEndTime()))
                .count();

        if (conflictCount > 0) {
            appointmentRepository.delete(saved);
            throw new BadRequestException("Slot was taken by a concurrent booking — please choose another time");
        }

        // Generate meaningful booking reference after save (ID is now available)
        String ref = generateBookingReference(saved);
        saved.setBookingReference(ref);
        saved = appointmentRepository.save(saved);

        log.info("Appointment booked: id={}, ref={}, patient={}, doctor={}, date={}, time={}",
                saved.getId(), saved.getBookingReference(), saved.getPatientName(), saved.getDoctorName(),
                saved.getAppointmentDate(), saved.getStartTime());

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_CREATED", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment booked for " + saved.getPatientName() + " with Dr. " + saved.getDoctorName());

        // BUG-006 fix: fire WhatsApp ONLY after the transaction commits successfully.
        // Previously this ran inside @Transactional — if the tx rolled back the notification
        // was already dispatched. afterCommit() runs in a separate thread post-commit.
        final Appointment committed = saved;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                whatsAppNotificationService.onAppointmentConfirmed(committed);
            }
        });

        AppointmentResponse response = appointmentMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "appointment_created", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Confirm
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Confirms a pending appointment.
     *
     * @param clinicId the tenant scope
     * @param appointmentId the appointment to confirm
     * @return the updated appointment
     * @throws BadRequestException if current status is not PENDING
     */
    @Transactional
    public AppointmentResponse confirm(String clinicId, String appointmentId) {
        Appointment appointment = findByIdOrThrow(clinicId, appointmentId);
        validateStatusTransition(appointment.getStatus(), AppointmentStatus.CONFIRMED);
        appointment.setStatus(AppointmentStatus.CONFIRMED);

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Appointment confirmed: id={}", saved.getId());

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_CONFIRMED", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment for " + saved.getPatientName() + " confirmed");

        // WhatsApp booking confirmation (spec §6.1) — best-effort, async.
        whatsAppNotificationService.onAppointmentConfirmed(saved);

        AppointmentResponse response = appointmentMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "appointment_updated", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Reschedule
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Reschedules an existing appointment to a new date/time window.
     * Re-validates the new slot via {@link SlotService} to prevent double booking.
     *
     * @param clinicId the tenant scope
     * @param appointmentId the appointment to reschedule
     * @param request  new date/time
     * @return the updated appointment
     * @throws BadRequestException if new slot is taken or current status does not allow rescheduling
     */
    @Transactional
    public AppointmentResponse reschedule(String clinicId, String appointmentId,
                                          RescheduleRequest request) {
        Appointment appointment = findByIdOrThrow(clinicId, appointmentId);

        // Only PENDING or CONFIRMED appointments can be rescheduled
        if (appointment.getStatus() == AppointmentStatus.COMPLETED
                || appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.NO_SHOW) {
            throw new BadRequestException(
                    "Cannot reschedule an appointment with status: " + appointment.getStatus());
        }

        if (!request.getNewEndTime().isAfter(request.getNewStartTime())) {
            throw new BadRequestException("newEndTime must be after newStartTime");
        }

        // Double-booking check on the new slot
        if (!slotService.isSlotAvailable(clinicId, appointment.getDoctorId(),
                request.getNewAppointmentDate(), request.getNewStartTime(), request.getNewEndTime())) {
            throw new BadRequestException("Selected slot is no longer available — please choose another time");
        }

        appointment.setAppointmentDate(request.getNewAppointmentDate());
        appointment.setStartTime(request.getNewStartTime());
        appointment.setEndTime(request.getNewEndTime());

        long durationMinutes = Duration.between(request.getNewStartTime(), request.getNewEndTime()).toMinutes();
        appointment.setDurationMinutes((int) durationMinutes);

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Appointment rescheduled: id={}, newDate={}, newTime={}",
                saved.getId(), saved.getAppointmentDate(), saved.getStartTime());

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_RESCHEDULED", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment for " + saved.getPatientName() + " rescheduled to " + saved.getAppointmentDate());

        // WhatsApp reschedule notice (spec §6 / Feature #7) — best-effort, async.
        whatsAppNotificationService.onAppointmentRescheduled(saved);

        AppointmentResponse response = appointmentMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "appointment_updated", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Cancel
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Cancels an appointment.
     *
     * @param clinicId the tenant scope
     * @param appointmentId the appointment to cancel
     * @param cancellationReason optional reason
     * @return the updated appointment
     * @throws BadRequestException if current status is CANCELLED or COMPLETED
     */
    @Transactional
    public AppointmentResponse cancel(String clinicId, String appointmentId,
                                      String cancellationReason) {
        Appointment appointment = findByIdOrThrow(clinicId, appointmentId);
        validateStatusTransition(appointment.getStatus(), AppointmentStatus.CANCELLED);
        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setCancellationReason(cancellationReason);

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Appointment cancelled: id={}, reason={}", saved.getId(), cancellationReason);

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_CANCELLED", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment for " + saved.getPatientName() + " cancelled: " + cancellationReason);

        // WhatsApp cancellation notice (spec §6.3 / Feature #6) — best-effort, async.
        whatsAppNotificationService.onAppointmentCancelled(saved);

        AppointmentResponse response = appointmentMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "appointment_cancelled", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Complete
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Marks an appointment as completed, recording the doctor's diagnosis,
     * treatment provided, and optional follow-up schedule.
     *
     * @param clinicId the tenant scope
     * @param appointmentId the appointment to complete
     * @param request  diagnosis, treatment, and follow-up details (all optional)
     * @return the updated appointment
     * @throws BadRequestException if current status is not PENDING or CONFIRMED
     */
    @Transactional
    public AppointmentResponse complete(String clinicId, String appointmentId,
                                        CompleteAppointmentRequest request) {
        Appointment appointment = findByIdOrThrow(clinicId, appointmentId);
        validateStatusTransition(appointment.getStatus(), AppointmentStatus.COMPLETED);

        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointment.setDiagnosis(request.getDiagnosis());
        appointment.setTreatment(request.getTreatment());
        appointment.setFollowUpDays(request.getFollowUpDays());

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Appointment completed: id={}, diagnosis={}, treatment={}, followUpDays={}",
                saved.getId(), saved.getDiagnosis(), saved.getTreatment(), saved.getFollowUpDays());

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_COMPLETED", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment for " + saved.getPatientName() + " completed");

        // WhatsApp review request + follow-up scheduling (spec §6.4/§6.5) — best-effort, async.
        whatsAppNotificationService.onAppointmentCompleted(saved);

        AppointmentResponse response = appointmentMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "appointment_completed", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Mark No Show
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Marks an appointment as a no-show.
     *
     * @param clinicId the tenant scope
     * @param appointmentId the appointment to mark
     * @return the updated appointment
     * @throws BadRequestException if current status is not PENDING or CONFIRMED
     */
    @Transactional
    public AppointmentResponse markNoShow(String clinicId, String appointmentId) {
        Appointment appointment = findByIdOrThrow(clinicId, appointmentId);
        validateStatusTransition(appointment.getStatus(), AppointmentStatus.NO_SHOW);
        appointment.setStatus(AppointmentStatus.NO_SHOW);

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Appointment marked as NO_SHOW: id={}", saved.getId());

        // Audit log
        auditLogService.logAppointmentEvent("APPOINTMENT_NO_SHOW", clinicId, getClinicName(clinicId),
                saved.getId(), "Appointment for " + saved.getPatientName() + " marked as no-show");

        return appointmentMapper.toResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read operations
    // ─────────────────────────────────────────────────────────────────────────

    public AppointmentResponse getById(String clinicId, String appointmentId) {
        return appointmentMapper.toResponse(findByIdOrThrow(clinicId, appointmentId));
    }

    public Page<AppointmentResponse> getByClinic(String clinicId, Pageable pageable) {
        return appointmentRepository.findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(appointmentMapper::toResponse);
    }

    public Page<AppointmentResponse> getByPatient(String clinicId, String patientId, Pageable pageable) {
        return appointmentRepository.findByClinicIdAndPatientIdAndDeletedFalse(clinicId, patientId, pageable)
                .map(appointmentMapper::toResponse);
    }

    public Page<AppointmentResponse> getByDoctor(String clinicId, String doctorId, Pageable pageable) {
        return appointmentRepository.findByClinicIdAndDoctorIdAndDeletedFalse(clinicId, doctorId, pageable)
                .map(appointmentMapper::toResponse);
    }

    public Page<AppointmentResponse> getByDate(String clinicId, LocalDate date, Pageable pageable) {
        return appointmentRepository.findByClinicIdAndAppointmentDateAndDeletedFalse(clinicId, date, pageable)
                .map(appointmentMapper::toResponse);
    }

    public Page<AppointmentResponse> getByStatus(String clinicId, AppointmentStatus status, Pageable pageable) {
        return appointmentRepository.findByClinicIdAndStatusAndDeletedFalse(clinicId, status, pageable)
                .map(appointmentMapper::toResponse);
    }

    public Page<AppointmentResponse> searchByPatientName(String clinicId, String query, Pageable pageable) {
        return appointmentRepository.searchByPatientName(clinicId, query, pageable)
                .map(appointmentMapper::toResponse);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    private Appointment findByIdOrThrow(String clinicId, String appointmentId) {
        return appointmentRepository.findByIdAndClinicIdAndDeletedFalse(appointmentId, clinicId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment not found with id: " + appointmentId));
    }

    /**
     * Resolves the patient for a booking request.
     * <ol>
     *   <li>If {@code patientId} is provided → find existing patient by ID</li>
     *   <li>If {@code patientName} + {@code mobile} provided → find by clinic+ mobile, or create new patient</li>
     *   <li>Otherwise → throw exception</li>
     * </ol>
     * Patient uniqueness rule: clinicId + mobile
     */
    private Patient resolvePatient(String clinicId, AppointmentRequest request) {
        // Mode 1: Use existing patient by ID
        if (request.getPatientId() != null && !request.getPatientId().isBlank()) {
            return patientRepository
                    .findByIdAndClinicIdAndDeletedFalse(request.getPatientId(), clinicId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Patient not found with id: " + request.getPatientId()));
        }

        // Mode 2: Find-or-create by mobile
        if (request.getPatientName() != null && !request.getPatientName().isBlank()
                && request.getMobile() != null && !request.getMobile().isBlank()) {
            return patientRepository.findByClinicIdAndMobileAndDeletedFalse(clinicId, request.getMobile())
                    .orElseGet(() -> {
                        log.info("Creating new patient: clinicId={}, name={}, mobile={}",
                                clinicId, request.getPatientName(), request.getMobile());
                        return patientRepository.save(Patient.builder()
                                .clinicId(clinicId)
                                .name(request.getPatientName().trim())
                                .mobile(request.getMobile())
                                .gender(request.getGender())
                                .dob(request.getDob())
                                .notes("Created from internal booking")
                                .build());
                    });
        }

        throw new BadRequestException("Either patientId or (patientName + mobile) must be provided");
    }

    /**
     * Enforces valid status transitions:
     * <pre>
     *   PENDING   → CONFIRMED, CANCELLED, NO_SHOW
     *   CONFIRMED → COMPLETED, CANCELLED, NO_SHOW
     *   COMPLETED → (terminal — no transitions)
     *   CANCELLED → (terminal — no transitions)
     *   NO_SHOW   → (terminal — no transitions)
     * </pre>
     */
    private void validateStatusTransition(AppointmentStatus current, AppointmentStatus next) {
        switch (current) {
            case PENDING -> {
                if (next != AppointmentStatus.CONFIRMED
                        && next != AppointmentStatus.CANCELLED
                        && next != AppointmentStatus.NO_SHOW) {
                    throw new BadRequestException("Cannot transition from PENDING to " + next);
                }
            }
            case CONFIRMED -> {
                if (next != AppointmentStatus.COMPLETED
                        && next != AppointmentStatus.CANCELLED
                        && next != AppointmentStatus.NO_SHOW) {
                    throw new BadRequestException("Cannot transition from CONFIRMED to " + next);
                }
            }
            case COMPLETED  -> throw new BadRequestException("Cannot change status of a completed appointment");
            case CANCELLED  -> throw new BadRequestException("Cannot change status of a cancelled appointment");
            case NO_SHOW    -> throw new BadRequestException("Cannot change status of a no-show appointment");
        }
    }

    /**
     * Resolves the clinic display name from the clinicId.
     * Falls back to "Unknown Clinic" if not found (non-blocking).
     */
    private String getClinicName(String clinicId) {
        return clinicRepository.findById(clinicId)
                .map(Clinic::getName)
                .orElse("Unknown Clinic");
    }

    /**
     * Generates a human-readable booking reference.
     * Format: APT-{YYYYMMDD}-{LAST6_OF_OBJECTID_UPPERCASE}
     * Example: APT-20260626-4F8A2C
     *
     * The date encodes the appointment date (not creation date) so patients
     * can cross-reference their booking slip against the calendar.
     */
    private String generateBookingReference(Appointment appointment) {
        String dateStr = appointment.getAppointmentDate()
                .format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
        String idSuffix = appointment.getId()
                .substring(Math.max(0, appointment.getId().length() - 6))
                .toUpperCase();
        return "APT-" + dateStr + "-" + idSuffix;
    }
}
