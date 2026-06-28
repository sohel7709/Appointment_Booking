package com.Booking.module.appointment.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.enums.AppointmentType;
import com.Booking.common.enums.Gender;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.config.websocket.WebSocketService;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.dto.CompleteAppointmentRequest;
import com.Booking.module.appointment.dto.RescheduleRequest;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.mapper.AppointmentMapper;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.service.SlotService;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.service.entity.Service;
import com.Booking.module.service.repository.ServiceRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private UserRepository userRepository;
    @Mock private ServiceRepository serviceRepository;
    @Mock private SlotService slotService;
    @Mock private WebSocketService webSocketService;
    @Spy private AppointmentMapper appointmentMapper = new AppointmentMapper();

    @InjectMocks
    private AppointmentService appointmentService;

    private static final String CLINIC_ID = "clinic-001";
    private static final String PATIENT_ID = "patient-001";
    private static final String DOCTOR_ID = "doctor-001";
    private static final String SERVICE_ID = "service-001";

    private Patient patient;
    private User doctor;
    private Service service;
    private AppointmentRequest request;

    @BeforeEach
    void setUp() {
        patient = Patient.builder()
                .id(PATIENT_ID)
                .clinicId(CLINIC_ID)
                .name("Rahul Sharma")
                .mobile("9876543210")
                .gender(Gender.MALE)
                .build();

        doctor = User.builder()
                .id(DOCTOR_ID)
                .clinicId(CLINIC_ID)
                .firstName("Dr. Priya")
                .lastName("Mehta")
                .build();

        service = Service.builder()
                .id(SERVICE_ID)
                .clinicId(CLINIC_ID)
                .name("General Consultation")
                .duration(30)
                .active(true)
                .build();

        request = AppointmentRequest.builder()
                .patientId(PATIENT_ID)
                .doctorId(DOCTOR_ID)
                .serviceId(SERVICE_ID)
                .appointmentType(AppointmentType.WALK_IN)
                .appointmentDate(LocalDate.now().plusDays(1))
                .startTime(LocalTime.of(10, 0))
                .endTime(LocalTime.of(10, 30))
                .remarks("Tooth pain")
                .build();
    }

    // ── Book ───────────────────────────────────────────────────────────

    @Test
    void book_shouldCreateAppointment_whenSlotIsAvailable() {
        when(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                .thenReturn(Optional.of(patient));
        when(userRepository.findById(DOCTOR_ID)).thenReturn(Optional.of(doctor));
        when(serviceRepository.findByIdAndClinicIdAndDeletedFalse(SERVICE_ID, CLINIC_ID))
                .thenReturn(Optional.of(service));
        when(slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID,
                request.getAppointmentDate(), request.getStartTime(), request.getEndTime()))
                .thenReturn(true);

        Appointment savedAppt = Appointment.builder()
                .id("appt-001")
                .clinicId(CLINIC_ID)
                .patientId(PATIENT_ID)
                .patientName(patient.getName())
                .doctorId(DOCTOR_ID)
                .doctorName(doctor.getFullName())
                .serviceId(SERVICE_ID)
                .serviceName(service.getName())
                .appointmentType(AppointmentType.WALK_IN)
                .appointmentDate(request.getAppointmentDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .durationMinutes(30)
                .status(AppointmentStatus.PENDING)
                .build();
        when(appointmentRepository.save(any(Appointment.class))).thenReturn(savedAppt);

        AppointmentResponse result = appointmentService.book(CLINIC_ID, request);

        assertThat(result).isNotNull();
        assertThat(result.getStatus()).isEqualTo(AppointmentStatus.PENDING);
        assertThat(result.getAppointmentType()).isEqualTo(AppointmentType.WALK_IN);
        assertThat(result.getPatientName()).isEqualTo("Rahul Sharma");
        assertThat(result.getDoctorName()).isEqualTo("Dr. Priya Mehta");
        assertThat(result.getServiceName()).isEqualTo("General Consultation");
        verify(appointmentRepository).save(any(Appointment.class));
    }

    @Test
    void book_shouldThrowBadRequestException_whenEndTimeBeforeStartTime() {
        request.setEndTime(LocalTime.of(9, 0));
        when(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                .thenReturn(Optional.of(patient));
        when(userRepository.findById(DOCTOR_ID)).thenReturn(Optional.of(doctor));
        when(serviceRepository.findByIdAndClinicIdAndDeletedFalse(SERVICE_ID, CLINIC_ID))
                .thenReturn(Optional.of(service));

        assertThatThrownBy(() -> appointmentService.book(CLINIC_ID, request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("endTime must be after startTime");
    }

    @Test
    void book_shouldThrowResourceNotFoundException_whenPatientNotFound() {
        when(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> appointmentService.book(CLINIC_ID, request))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Patient not found");
    }

    @Test
    void book_shouldThrowBadRequestException_whenSlotNotAvailable() {
        when(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                .thenReturn(Optional.of(patient));
        when(userRepository.findById(DOCTOR_ID)).thenReturn(Optional.of(doctor));
        when(serviceRepository.findByIdAndClinicIdAndDeletedFalse(SERVICE_ID, CLINIC_ID))
                .thenReturn(Optional.of(service));
        when(slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID,
                request.getAppointmentDate(), request.getStartTime(), request.getEndTime()))
                .thenReturn(false);

        assertThatThrownBy(() -> appointmentService.book(CLINIC_ID, request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("slot is no longer available");
    }

    // ── Confirm ────────────────────────────────────────────────────────

    @Test
    void confirm_shouldTransitionPendingToConfirmed() {
        Appointment pendingAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.PENDING).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(pendingAppt));

        // The service will modify pendingAppt and save it — mock save to return the modified one
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse result = appointmentService.confirm(CLINIC_ID, "appt-001");

        assertThat(result.getStatus()).isEqualTo(AppointmentStatus.CONFIRMED);
    }

    @Test
    void confirm_shouldThrow_whenAlreadyConfirmed() {
        Appointment confirmedAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.CONFIRMED).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(confirmedAppt));

        assertThatThrownBy(() -> appointmentService.confirm(CLINIC_ID, "appt-001"))
                .isInstanceOf(BadRequestException.class);
    }

    // ── Cancel ─────────────────────────────────────────────────────────

    @Test
    void cancel_shouldSetCancelledStatus() {
        Appointment pendingAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.PENDING).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(pendingAppt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse result = appointmentService.cancel(CLINIC_ID, "appt-001",
                "Patient requested");

        assertThat(result.getStatus()).isEqualTo(AppointmentStatus.CANCELLED);
        assertThat(result.getCancellationReason()).isEqualTo("Patient requested");
    }

    // ── Complete ───────────────────────────────────────────────────────

    @Test
    void complete_shouldTransitionConfirmedToCompleted() {
        Appointment confirmedAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.CONFIRMED).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(confirmedAppt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        CompleteAppointmentRequest completeReq = CompleteAppointmentRequest.builder()
                .diagnosis("Acute pulpitis")
                .treatment("Root canal started")
                .followUpDays(7)
                .build();

        AppointmentResponse result = appointmentService.complete(CLINIC_ID, "appt-001", completeReq);

        assertThat(result.getStatus()).isEqualTo(AppointmentStatus.COMPLETED);
    }

    @Test
    void complete_shouldThrowBadRequestException_whenPending() {
        Appointment pendingAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.PENDING).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(pendingAppt));

        assertThatThrownBy(() -> appointmentService.complete(CLINIC_ID, "appt-001", new CompleteAppointmentRequest()))
                .isInstanceOf(BadRequestException.class);
    }

    // ── Mark No Show ───────────────────────────────────────────────────

    @Test
    void markNoShow_shouldSetNoShowStatus() {
        Appointment pendingAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .status(AppointmentStatus.PENDING).build();
        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(pendingAppt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse result = appointmentService.markNoShow(CLINIC_ID, "appt-001");

        assertThat(result.getStatus()).isEqualTo(AppointmentStatus.NO_SHOW);
    }

    // ── Reschedule ─────────────────────────────────────────────────────

    @Test
    void reschedule_shouldUpdateDateTime() {
        Appointment pendingAppt = Appointment.builder()
                .id("appt-001").clinicId(CLINIC_ID)
                .doctorId(DOCTOR_ID)
                .status(AppointmentStatus.PENDING)
                .build();
        RescheduleRequest rescheduleRequest = new RescheduleRequest();
        rescheduleRequest.setNewAppointmentDate(LocalDate.now().plusDays(3));
        rescheduleRequest.setNewStartTime(LocalTime.of(14, 0));
        rescheduleRequest.setNewEndTime(LocalTime.of(14, 30));

        when(appointmentRepository.findByIdAndClinicIdAndDeletedFalse("appt-001", CLINIC_ID))
                .thenReturn(Optional.of(pendingAppt));
        when(slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID,
                rescheduleRequest.getNewAppointmentDate(),
                rescheduleRequest.getNewStartTime(),
                rescheduleRequest.getNewEndTime()))
                .thenReturn(true);
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse result = appointmentService.reschedule(CLINIC_ID, "appt-001", rescheduleRequest);

        assertThat(result.getAppointmentDate()).isEqualTo(rescheduleRequest.getNewAppointmentDate());
        assertThat(result.getStartTime()).isEqualTo(rescheduleRequest.getNewStartTime());
    }
}