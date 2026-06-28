package com.Booking.module.publicbooking.service;

import com.Booking.common.enums.AppointmentType;
import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.service.DoctorAvailabilityService;
import com.Booking.module.availability.service.SlotService;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.publicbooking.dto.PublicAppointmentBookingRequest;
import com.Booking.module.publicbooking.dto.PublicBookingResponse;
import com.Booking.module.publicbooking.dto.PublicClinicResponse;
import com.Booking.module.publicbooking.dto.PublicDoctorResponse;
import com.Booking.module.publicbooking.dto.PublicServiceResponse;
import com.Booking.module.publicbooking.dto.PublicWorkingHoursResponse;
import com.Booking.module.service.repository.ServiceRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Business logic for the Public Booking flow.
 *
 * <p>All operations are unauthenticated and multi-tenant via the {@code slug} path parameter.
 * The slug is resolved to a {@link Clinic} (must be {@link ClinicStatus#ACTIVE}) before any
 * downstream operation. This ensures clinic isolation even for unauthenticated callers.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PublicBookingService {

    private final ClinicRepository clinicRepository;
    private final ServiceRepository serviceRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final SlotService slotService;
    private final DoctorAvailabilityService availabilityService;
    private final AppointmentService appointmentService;
    private final PublicBookingNotificationService notificationService;
    private final com.Booking.module.admin.service.AuditLogService auditLogService;

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/organizations/{slug}
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns the public-facing clinic profile including doctors, services, and working hours.
     */
    public PublicClinicResponse getClinicBySlug(String slug) {
        log.debug("Public clinic lookup: slug={}", slug);
        Clinic clinic = findActiveClinic(slug);
        return enrichClinicResponse(clinic);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/doctors/{doctorId}/slots
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns available time-slots for a specific doctor on a given date.
     * Resolves the clinic from the doctor's record automatically.
     */
    public List<TimeSlotResponse> getDoctorSlots(String doctorId, LocalDate date) {
        log.debug("Public slot lookup: doctorId={}, date={}", doctorId, date);
        User doctor = userRepository.findByIdAndDeletedFalse(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));
        if (doctor.getClinicId() == null) {
            throw new BadRequestException("Doctor is not associated with any clinic");
        }
        return slotService.getSlots(doctor.getClinicId(), doctorId, date)
                .stream()
                .filter(slot -> slot.getStatus() == TimeSlotResponse.SlotStatus.AVAILABLE)
                .toList();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/clinics/{slug}/services
    // ─────────────────────────────────────────────────────────────────────────

    public List<PublicServiceResponse> getServicesByClinicSlug(String slug) {
        Clinic clinic = findActiveClinic(slug);
        log.debug("Public services lookup: slug={}, clinicId={}", slug, clinic.getId());
        return serviceRepository.findAllByClinicIdAndActiveAndDeletedFalse(clinic.getId(), true)
                .stream()
                .map(this::toServiceResponse)
                .toList();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /public/clinics/{slug}/slots
    // ─────────────────────────────────────────────────────────────────────────

    public List<TimeSlotResponse> getAvailableSlots(String slug, String doctorId, LocalDate date) {
        Clinic clinic = findActiveClinic(slug);
        log.debug("Public slot lookup: slug={}, doctorId={}, date={}", slug, doctorId, date);
        return slotService.getSlots(clinic.getId(), doctorId, date)
                .stream()
                .filter(slot -> slot.getStatus() == TimeSlotResponse.SlotStatus.AVAILABLE)
                .toList();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /public/appointments
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Books an appointment publicly. The request includes clinicSlug, slot (time string),
     * patient details. Patient is resolved via clinicId + mobile (find or create).
     */
    @Transactional
    public PublicBookingResponse bookAppointment(String slug, PublicAppointmentBookingRequest request) {
        Clinic clinic = findActiveClinic(slug);
        log.info("Public booking: slug={}, mobile={}, doctorId={}, date={}, slot={}",
                slug, request.getMobile(), request.getDoctorId(),
                request.getAppointmentDate(), request.getSlot());

        // ── Validate date not past ──────────────────────────────────────────
        if (request.getAppointmentDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Appointment date cannot be in the past");
        }

        // ── Validate doctor exists and belongs to this clinic ───────────────
        User doctor = userRepository.findByIdAndClinicIdAndDeletedFalse(
                        request.getDoctorId(), clinic.getId())
                .orElseThrow(() -> new BadRequestException(
                        "Doctor not found or does not belong to this clinic"));
        log.debug("Doctor validated: id={}, name={}", doctor.getId(), doctor.getFullName());

        // ── Resolve patient (find or create by clinicId + mobile) ─────────────
        Patient patient = findOrCreatePatient(clinic.getId(), request);
        log.debug("Patient resolved: id={}, name={}", patient.getId(), patient.getName());

        // ── Parse slot time ──────────────────────────────────────────────────
        LocalTime slotTime = LocalTime.parse(request.getSlot(), DateTimeFormatter.ofPattern("HH:mm"));

        // ── Resolve service duration for endTime calculation ─────────────────
        long durationMinutes = 30; // default 30 min if no service selected
        if (request.getServiceId() != null && !request.getServiceId().isBlank()) {
            com.Booking.module.service.entity.Service service = serviceRepository
                    .findByIdAndClinicIdAndDeletedFalse(request.getServiceId(), clinic.getId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Service not found with id: " + request.getServiceId()));
            durationMinutes = service.getDuration();
        }
        LocalTime endTime = slotTime.plusMinutes(durationMinutes);

        // ── Validate slot availability ──────────────────────────────────────
        if (!slotService.isSlotAvailable(clinic.getId(), request.getDoctorId(),
                request.getAppointmentDate(), slotTime, endTime)) {
            throw new BadRequestException("Selected slot is no longer available — please choose another time");
        }

        // ── Create appointment ──────────────────────────────────────────────
        AppointmentResponse appointment = appointmentService.book(
                clinic.getId(),
                AppointmentRequest.builder()
                        .patientId(patient.getId())
                        .doctorId(request.getDoctorId())
                        .serviceId(request.getServiceId())
                        .appointmentType(AppointmentType.ONLINE_BOOKING)
                        .appointmentDate(request.getAppointmentDate())
                        .startTime(slotTime)
                        .endTime(endTime)
                        .remarks(request.getRemarks())
                        .build()
        );

        boolean notificationTriggered = notificationService.appointmentBooked(clinic, appointment, request);
        log.info("Public booking complete: appointmentId={}, notificationTriggered={}",
                appointment.getId(), notificationTriggered);

        return PublicBookingResponse.builder()
                .clinicId(clinic.getId())
                .clinicSlug(clinic.getSlug())
                .appointment(appointment)
                .notificationTriggered(notificationTriggered)
                .build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    private Clinic findActiveClinic(String slug) {
        // Accept ACTIVE or TRIAL clinics for public booking
        return clinicRepository.findBySlugAndDeletedFalse(slug)
                .filter(c -> c.getStatus() == ClinicStatus.ACTIVE || c.getStatus() == ClinicStatus.TRIAL)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic not found with slug: " + slug));
    }

    /**
     * Finds an existing patient by mobile within the clinic, or creates a new one.
     * This ensures the same patient is not duplicated on multiple bookings.
     * Patient uniqueness rule: clinicId + mobile.
     */
    private Patient findOrCreatePatient(String clinicId, PublicAppointmentBookingRequest request) {
        return patientRepository.findByClinicIdAndMobileAndDeletedFalse(clinicId, request.getMobile())
                .orElseGet(() -> {
                    log.info("Creating new patient from public booking: clinicId={}, mobile={}",
                            clinicId, request.getMobile());
                    return patientRepository.save(Patient.builder()
                            .clinicId(clinicId)
                            .name(request.getPatientName().trim())
                            .mobile(request.getMobile())
                            .gender(request.getGender())
                            .dob(request.getDob())
                            .notes("Created from public booking")
                            .build());
                });
    }

    /**
     * Enriches the clinic response with doctors, services, and working hours.
     */
    private PublicClinicResponse enrichClinicResponse(Clinic clinic) {
        List<PublicDoctorResponse> doctors = userRepository
                .findByClinicIdAndRoleAndActiveTrueAndDeletedFalse(clinic.getId(),
                        com.Booking.common.enums.Role.DOCTOR)
                .stream()
                .map(doc -> PublicDoctorResponse.builder()
                        .id(doc.getId())
                        .name(doc.getFullName())
                        .specialization("General") // extend as needed
                        .build())
                .toList();

        List<PublicServiceResponse> services = serviceRepository
                .findAllByClinicIdAndActiveAndDeletedFalse(clinic.getId(), true)
                .stream()
                .map(this::toServiceResponse)
                .toList();

        PublicWorkingHoursResponse workingHours = buildWorkingHoursResponse(clinic.getId());

        return PublicClinicResponse.builder()
                .id(clinic.getId())
                .name(clinic.getName())
                .slug(clinic.getSlug())
                .logo(clinic.getLogo())
                .phone(clinic.getPhone())
                .email(clinic.getEmail())
                .address(clinic.getAddress())
                .description(null) // extend as needed
                .doctors(doctors)
                .services(services)
                .workingHours(workingHours)
                .build();
    }

    private PublicWorkingHoursResponse buildWorkingHoursResponse(String clinicId) {
        // For simplicity, return empty — extend to fetch from DoctorAvailability
        return PublicWorkingHoursResponse.builder()
                .days(List.of())
                .holidays(List.of())
                .build();
    }

    private PublicServiceResponse toServiceResponse(com.Booking.module.service.entity.Service service) {
        return PublicServiceResponse.builder()
                .id(service.getId())
                .name(service.getName())
                .duration(service.getDuration())
                .price(service.getPrice())
                .description(service.getDescription())
                .build();
    }
}