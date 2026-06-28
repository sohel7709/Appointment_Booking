package com.Booking.module.publicbooking.service;

import com.Booking.common.enums.AppointmentType;
import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.module.availability.dto.TimeSlotResponse;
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
import com.Booking.module.service.repository.ServiceRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.module.admin.service.AuditLogService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link PublicBookingService}.
 */
@ExtendWith(MockitoExtension.class)
class PublicBookingServiceTest {

    private static final String SLUG = "smile-dental";
    private static final String CLINIC_ID = "clinic-1";
    private static final String DOCTOR_ID = "doc-1";
    private static final String PATIENT_ID = "pat-1";
    private static final String SERVICE_ID = "ser-1";
    private static final LocalDate FUTURE_DATE = LocalDate.now().plusDays(5);

    @Mock private ClinicRepository clinicRepository;
    @Mock private ServiceRepository serviceRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private UserRepository userRepository;
    @Mock private SlotService slotService;
    @Mock private com.Booking.module.availability.service.DoctorAvailabilityService availabilityService;
    @Mock private AppointmentService appointmentService;
    @Mock private PublicBookingNotificationService notificationService;
    @Mock private AuditLogService auditLogService;

    private PublicBookingService publicBookingService;

    private Clinic activeClinic;
    private User activeDoctor;
    private Patient existingPatient;

    @BeforeEach
    void setUp() {
        publicBookingService = new PublicBookingService(
                clinicRepository, serviceRepository, patientRepository,
                userRepository, slotService, availabilityService,
                appointmentService, notificationService, auditLogService);

        activeClinic = Clinic.builder()
                .id(CLINIC_ID)
                .name("Smile Dental Clinic")
                .slug(SLUG)
                .logo("https://cdn.example.com/logo.png")
                .phone("+919999999999")
                .email("info@smiledental.com")
                .address("123 Main St, Mumbai")
                .status(ClinicStatus.ACTIVE)
                .build();

        activeDoctor = User.builder()
                .id(DOCTOR_ID)
                .firstName("Priya")
                .lastName("Mehta")
                .email("priya@clinic.com")
                .role(Role.DOCTOR)
                .clinicId(CLINIC_ID)
                .active(true)
                .build();

        existingPatient = Patient.builder()
                .id(PATIENT_ID)
                .clinicId(CLINIC_ID)
                .name("Rahul Sharma")
                .mobile("9876543210")
                .build();
    }

    // ========================================================================
    // getClinicBySlug
    // ========================================================================

    @Nested
    class GetClinicBySlug {

        @Test
        void shouldReturnClinicWithDoctorsAndServices_whenSlugExists() {
            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByClinicIdAndRoleAndActiveTrueAndDeletedFalse(
                    CLINIC_ID, Role.DOCTOR))
                    .thenReturn(List.of(activeDoctor));
            when(serviceRepository.findAllByClinicIdAndActiveAndDeletedFalse(CLINIC_ID, true))
                    .thenReturn(List.of(
                            com.Booking.module.service.entity.Service.builder()
                                    .id(SERVICE_ID)
                                    .name("General Checkup")
                                    .duration(30)
                                    .price(new BigDecimal("500.00"))
                                    .description("Standard checkup")
                                    .build()
                    ));

            PublicClinicResponse response = publicBookingService.getClinicBySlug(SLUG);

            assertThat(response).isNotNull();
            assertThat(response.getId()).isEqualTo(CLINIC_ID);
            assertThat(response.getName()).isEqualTo("Smile Dental Clinic");
            assertThat(response.getSlug()).isEqualTo(SLUG);
            assertThat(response.getLogo()).isEqualTo("https://cdn.example.com/logo.png");
            assertThat(response.getPhone()).isEqualTo("+919999999999");
            assertThat(response.getDoctors()).hasSize(1);
            assertThat(response.getDoctors().get(0).getId()).isEqualTo(DOCTOR_ID);
            assertThat(response.getDoctors().get(0).getName()).isEqualTo("Priya Mehta");
            assertThat(response.getServices()).hasSize(1);
            assertThat(response.getServices().get(0).getName()).isEqualTo("General Checkup");
        }

        @Test
        void shouldThrow_whenSlugNotFound() {
            when(clinicRepository.findBySlugAndDeletedFalse("unknown"))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> publicBookingService.getClinicBySlug("unknown"))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessageContaining("Clinic not found with slug: unknown");
        }

        @Test
        void shouldThrow_whenClinicIsInactive() {
            Clinic inactive = Clinic.builder()
                    .id(CLINIC_ID)
                    .slug(SLUG)
                    .status(ClinicStatus.SUSPENDED)
                    .build();
            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(inactive));

            assertThatThrownBy(() -> publicBookingService.getClinicBySlug(SLUG))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessageContaining("Clinic not found with slug: " + SLUG);
        }
    }

    // ========================================================================
    // getDoctorSlots
    // ========================================================================

    @Nested
    class GetDoctorSlots {

        @Test
        void shouldReturnAvailableSlots() {
            when(userRepository.findByIdAndDeletedFalse(DOCTOR_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(slotService.getSlots(CLINIC_ID, DOCTOR_ID, FUTURE_DATE))
                    .thenReturn(List.of(
                            TimeSlotResponse.builder()
                                    .startTime(LocalTime.of(10, 0))
                                    .endTime(LocalTime.of(10, 30))
                                    .status(TimeSlotResponse.SlotStatus.AVAILABLE)
                                    .build(),
                            TimeSlotResponse.builder()
                                    .startTime(LocalTime.of(11, 0))
                                    .endTime(LocalTime.of(11, 30))
                                    .status(TimeSlotResponse.SlotStatus.BOOKED)
                                    .build()
                    ));

            List<TimeSlotResponse> slots = publicBookingService.getDoctorSlots(DOCTOR_ID, FUTURE_DATE);

            assertThat(slots).hasSize(1);
            assertThat(slots.get(0).getStartTime()).isEqualTo(LocalTime.of(10, 0));
        }

        @Test
        void shouldThrow_whenDoctorNotFound() {
            when(userRepository.findByIdAndDeletedFalse("unknown"))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> publicBookingService.getDoctorSlots("unknown", FUTURE_DATE))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessageContaining("Doctor not found with id: unknown");
        }

        @Test
        void shouldThrow_whenDoctorHasNoClinic() {
            User orphanDoctor = User.builder()
                    .id("orphan").clinicId(null).build();
            when(userRepository.findByIdAndDeletedFalse("orphan"))
                    .thenReturn(Optional.of(orphanDoctor));

            assertThatThrownBy(() -> publicBookingService.getDoctorSlots("orphan", FUTURE_DATE))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Doctor is not associated with any clinic");
        }
    }

    // ========================================================================
    // getAvailableSlots
    // ========================================================================

    @Nested
    class GetAvailableSlots {

        @Test
        void shouldReturnOnlyAvailableSlots() {
            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(slotService.getSlots(CLINIC_ID, DOCTOR_ID, FUTURE_DATE))
                    .thenReturn(List.of(
                            TimeSlotResponse.builder()
                                    .startTime(LocalTime.of(9, 0))
                                    .endTime(LocalTime.of(9, 30))
                                    .status(TimeSlotResponse.SlotStatus.AVAILABLE)
                                    .build()
                    ));

            List<TimeSlotResponse> slots = publicBookingService.getAvailableSlots(SLUG, DOCTOR_ID, FUTURE_DATE);

            assertThat(slots).hasSize(1);
        }
    }

    // ========================================================================
    // getServicesByClinicSlug
    // ========================================================================

    @Nested
    class GetServicesByClinicSlug {

        @Test
        void shouldReturnActiveServices() {
            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(serviceRepository.findAllByClinicIdAndActiveAndDeletedFalse(CLINIC_ID, true))
                    .thenReturn(List.of(
                            com.Booking.module.service.entity.Service.builder()
                                    .id(SERVICE_ID)
                                    .name("Teeth Cleaning")
                                    .duration(45)
                                    .price(new BigDecimal("800.00"))
                                    .description("Professional cleaning")
                                    .build()
                    ));

            List<PublicServiceResponse> services = publicBookingService.getServicesByClinicSlug(SLUG);

            assertThat(services).hasSize(1);
            assertThat(services.get(0).getName()).isEqualTo("Teeth Cleaning");
            assertThat(services.get(0).getDuration()).isEqualTo(45);
            assertThat(services.get(0).getPrice()).isEqualByComparingTo(new BigDecimal("800.00"));
        }
    }

    // ========================================================================
    // bookAppointment
    // ========================================================================

    @Nested
    class BookAppointment {

        @Test
        void shouldBookAppointmentSuccessfully() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .serviceId(SERVICE_ID)
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("10:30")
                    .remarks("Tooth pain")
                    .build();

            com.Booking.module.service.entity.Service mockService = com.Booking.module.service.entity.Service.builder()
                    .id(SERVICE_ID)
                    .name("General Checkup")
                    .duration(30)
                    .price(new BigDecimal("500.00"))
                    .active(true)
                    .build();

            AppointmentResponse mockAppointment = AppointmentResponse.builder()
                    .id("apt-1")
                    .clinicId(CLINIC_ID)
                    .doctorId(DOCTOR_ID)
                    .appointmentDate(FUTURE_DATE)
                    .startTime(LocalTime.of(10, 30))
                    .endTime(LocalTime.of(11, 0))
                    .status(com.Booking.common.enums.AppointmentStatus.PENDING)
                    .appointmentType(AppointmentType.ONLINE_BOOKING)
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse(DOCTOR_ID, CLINIC_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(patientRepository.findByClinicIdAndMobileAndDeletedFalse(CLINIC_ID, "9876543210"))
                    .thenReturn(Optional.empty());
            when(patientRepository.save(any(Patient.class)))
                    .thenReturn(existingPatient);
            when(serviceRepository.findByIdAndClinicIdAndDeletedFalse(SERVICE_ID, CLINIC_ID))
                    .thenReturn(Optional.of(mockService));
            when(slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, FUTURE_DATE,
                    LocalTime.of(10, 30), LocalTime.of(11, 0)))
                    .thenReturn(true);
            when(appointmentService.book(eq(CLINIC_ID), any(AppointmentRequest.class)))
                    .thenReturn(mockAppointment);
            when(notificationService.appointmentBooked(any(), any(), any()))
                    .thenReturn(true);

            PublicBookingResponse response = publicBookingService.bookAppointment(SLUG, request);

            assertThat(response).isNotNull();
            assertThat(response.getClinicId()).isEqualTo(CLINIC_ID);
            assertThat(response.getClinicSlug()).isEqualTo(SLUG);
            assertThat(response.getAppointment()).isNotNull();
            assertThat(response.getAppointment().getId()).isEqualTo("apt-1");
            assertThat(response.isNotificationTriggered()).isTrue();

            // Verify patient was created (not found)
            ArgumentCaptor<Patient> patientCaptor = ArgumentCaptor.forClass(Patient.class);
            verify(patientRepository).save(patientCaptor.capture());
            assertThat(patientCaptor.getValue().getName()).isEqualTo("Rahul Sharma");
            assertThat(patientCaptor.getValue().getMobile()).isEqualTo("9876543210");
            assertThat(patientCaptor.getValue().getNotes()).isEqualTo("Created from public booking");
        }

        @Test
        void shouldReuseExistingPatient_whenMobileAlreadyExists() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("10:30")
                    .build();

            AppointmentResponse mockAppointment = AppointmentResponse.builder()
                    .id("apt-2")
                    .clinicId(CLINIC_ID)
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse(DOCTOR_ID, CLINIC_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(patientRepository.findByClinicIdAndMobileAndDeletedFalse(CLINIC_ID, "9876543210"))
                    .thenReturn(Optional.of(existingPatient));
            when(slotService.isSlotAvailable(any(), any(), any(), any(), any()))
                    .thenReturn(true);
            when(appointmentService.book(eq(CLINIC_ID), any(AppointmentRequest.class)))
                    .thenReturn(mockAppointment);
            when(notificationService.appointmentBooked(any(), any(), any()))
                    .thenReturn(false);

            PublicBookingResponse response = publicBookingService.bookAppointment(SLUG, request);

            assertThat(response.getAppointment().getId()).isEqualTo("apt-2");
            assertThat(response.isNotificationTriggered()).isFalse();
            verify(patientRepository, never()).save(any(Patient.class));
        }

        @Test
        void shouldThrow_whenDateIsInPast() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(LocalDate.now().minusDays(1))
                    .slot("10:30")
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));

            assertThatThrownBy(() -> publicBookingService.bookAppointment(SLUG, request))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Appointment date cannot be in the past");
        }

        @Test
        void shouldThrow_whenDoctorNotInClinic() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId("other-doc")
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("10:30")
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse("other-doc", CLINIC_ID))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> publicBookingService.bookAppointment(SLUG, request))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Doctor not found or does not belong to this clinic");
        }

        @Test
        void shouldThrow_whenSlotIsAlreadyBooked() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("10:30")
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse(DOCTOR_ID, CLINIC_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(patientRepository.findByClinicIdAndMobileAndDeletedFalse(CLINIC_ID, "9876543210"))
                    .thenReturn(Optional.of(existingPatient));
            when(slotService.isSlotAvailable(any(), any(), any(), any(), any()))
                    .thenReturn(false);

            assertThatThrownBy(() -> publicBookingService.bookAppointment(SLUG, request))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Selected slot is no longer available");
        }

        @Test
        void shouldThrow_whenServiceNotFound() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .serviceId("invalid-service")
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("10:30")
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse(DOCTOR_ID, CLINIC_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(patientRepository.findByClinicIdAndMobileAndDeletedFalse(CLINIC_ID, "9876543210"))
                    .thenReturn(Optional.of(existingPatient));
            when(serviceRepository.findByIdAndClinicIdAndDeletedFalse("invalid-service", CLINIC_ID))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> publicBookingService.bookAppointment(SLUG, request))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessageContaining("Service not found with id: invalid-service");
        }

        @Test
        void shouldDefaultTo30Min_whenNoServiceSelected() {
            PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                    .clinicSlug(SLUG)
                    .doctorId(DOCTOR_ID)
                    .patientName("Rahul Sharma")
                    .mobile("9876543210")
                    .appointmentDate(FUTURE_DATE)
                    .slot("14:00")
                    .build();

            AppointmentResponse mockAppointment = AppointmentResponse.builder()
                    .id("apt-3")
                    .clinicId(CLINIC_ID)
                    .build();

            when(clinicRepository.findBySlugAndDeletedFalse(SLUG))
                    .thenReturn(Optional.of(activeClinic));
            when(userRepository.findByIdAndClinicIdAndDeletedFalse(DOCTOR_ID, CLINIC_ID))
                    .thenReturn(Optional.of(activeDoctor));
            when(patientRepository.findByClinicIdAndMobileAndDeletedFalse(CLINIC_ID, "9876543210"))
                    .thenReturn(Optional.of(existingPatient));
            when(slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, FUTURE_DATE,
                    LocalTime.of(14, 0), LocalTime.of(14, 30)))
                    .thenReturn(true);
            when(appointmentService.book(eq(CLINIC_ID), any(AppointmentRequest.class)))
                    .thenReturn(mockAppointment);
            when(notificationService.appointmentBooked(any(), any(), any()))
                    .thenReturn(true);

            PublicBookingResponse response = publicBookingService.bookAppointment(SLUG, request);

            assertThat(response).isNotNull();
            ArgumentCaptor<AppointmentRequest> requestCaptor = ArgumentCaptor.forClass(AppointmentRequest.class);
            verify(appointmentService).book(eq(CLINIC_ID), requestCaptor.capture());
            assertThat(requestCaptor.getValue().getStartTime()).isEqualTo(LocalTime.of(14, 0));
            assertThat(requestCaptor.getValue().getEndTime()).isEqualTo(LocalTime.of(14, 30));
        }
    }
}
