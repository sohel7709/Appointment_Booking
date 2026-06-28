package com.Booking.module.publicbooking.controller;

import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.service.AppointmentService;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.service.SlotService;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.publicbooking.dto.PublicAppointmentBookingRequest;
import com.Booking.module.publicbooking.dto.PublicBookingResponse;
import com.Booking.module.publicbooking.dto.PublicClinicResponse;
import com.Booking.module.publicbooking.dto.PublicDoctorResponse;
import com.Booking.module.publicbooking.dto.PublicServiceResponse;
import com.Booking.module.publicbooking.service.PublicBookingNotificationService;
import com.Booking.module.publicbooking.service.PublicBookingService;
import com.Booking.module.service.repository.ServiceRepository;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.module.admin.service.AuditLogService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests for {@link PublicBookingController}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@SuppressWarnings("deprecation")
class PublicBookingControllerTest {

    private static final String SLUG = "smile-dental";
    private static final String CLINIC_ID = "clinic-1";
    private static final String DOCTOR_ID = "doc-1";
    private static final String SERVICE_ID = "ser-1";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private PublicBookingService publicBookingService;
    @MockBean private ClinicRepository clinicRepository;
    @MockBean private ServiceRepository serviceRepository;
    @MockBean private PatientRepository patientRepository;
    @MockBean private UserRepository userRepository;
    @MockBean private SlotService slotService;
    @MockBean private com.Booking.module.availability.service.DoctorAvailabilityService availabilityService;
    @MockBean private AppointmentService appointmentService;
    @MockBean private PublicBookingNotificationService notificationService;
    @MockBean private AuditLogService auditLogService;

    // ========================================================================
    // GET /public/organizations/{slug}
    // ========================================================================

    @Test
    void getOrganization_shouldReturnClinicProfile() throws Exception {
        PublicClinicResponse mockResponse = PublicClinicResponse.builder()
                .id(CLINIC_ID)
                .name("Smile Dental Clinic")
                .slug(SLUG)
                .logo("https://cdn.example.com/logo.png")
                .phone("+919999999999")
                .doctors(List.of(
                        PublicDoctorResponse.builder()
                                .id(DOCTOR_ID)
                                .name("Dr. Priya Mehta")
                                .specialization("General")
                                .build()
                ))
                .services(List.of(
                        PublicServiceResponse.builder()
                                .id(SERVICE_ID)
                                .name("Cleaning")
                                .duration(30)
                                .price(new BigDecimal("500.00"))
                                .build()
                ))
                .build();

        when(publicBookingService.getClinicBySlug(SLUG)).thenReturn(mockResponse);

        mockMvc.perform(get("/public/organizations/{slug}", SLUG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(CLINIC_ID))
                .andExpect(jsonPath("$.data.name").value("Smile Dental Clinic"))
                .andExpect(jsonPath("$.data.logo").value("https://cdn.example.com/logo.png"))
                .andExpect(jsonPath("$.data.doctors").isArray())
                .andExpect(jsonPath("$.data.doctors[0].id").value(DOCTOR_ID))
                .andExpect(jsonPath("$.data.services").isArray());
    }

    // ========================================================================
    // GET /public/clinics/{slug}
    // ========================================================================

    @Test
    void getClinicBySlug_shouldReturnClinicProfile() throws Exception {
        PublicClinicResponse mockResponse = PublicClinicResponse.builder()
                .id(CLINIC_ID)
                .name("Smile Dental Clinic")
                .slug(SLUG)
                .build();

        when(publicBookingService.getClinicBySlug(SLUG)).thenReturn(mockResponse);

        mockMvc.perform(get("/public/clinics/{slug}", SLUG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(CLINIC_ID));
    }

    // ========================================================================
    // GET /public/clinics/{slug}/services
    // ========================================================================

    @Test
    void getServicesByClinic_shouldReturnServices() throws Exception {
        when(publicBookingService.getServicesByClinicSlug(SLUG))
                .thenReturn(List.of(
                        PublicServiceResponse.builder()
                                .id(SERVICE_ID)
                                .name("Checkup")
                                .duration(30)
                                .price(new BigDecimal("500.00"))
                                .build()
                ));

        mockMvc.perform(get("/public/clinics/{slug}/services", SLUG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].id").value(SERVICE_ID));
    }

    // ========================================================================
    // GET /public/clinics/{slug}/slots
    // ========================================================================

    @Test
    void getAvailableSlots_shouldReturnSlots() throws Exception {
        when(publicBookingService.getAvailableSlots(eq(SLUG), eq(DOCTOR_ID), any(LocalDate.class)))
                .thenReturn(List.of(
                        TimeSlotResponse.builder()
                                .startTime(LocalTime.of(10, 0))
                                .endTime(LocalTime.of(10, 30))
                                .status(TimeSlotResponse.SlotStatus.AVAILABLE)
                                .build()
                ));

        mockMvc.perform(get("/public/clinics/{slug}/slots", SLUG)
                        .param("doctorId", DOCTOR_ID)
                        .param("date", "2026-06-25"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].startTime").value("10:00"));
    }

    // ========================================================================
    // GET /public/doctors/{doctorId}/slots
    // ========================================================================

    @Test
    void getDoctorSlots_shouldReturnSlots() throws Exception {
        when(publicBookingService.getDoctorSlots(eq(DOCTOR_ID), any(LocalDate.class)))
                .thenReturn(List.of(
                        TimeSlotResponse.builder()
                                .startTime(LocalTime.of(9, 0))
                                .endTime(LocalTime.of(9, 30))
                                .status(TimeSlotResponse.SlotStatus.AVAILABLE)
                                .build()
                ));

        mockMvc.perform(get("/public/doctors/{doctorId}/slots", DOCTOR_ID)
                        .param("date", "2026-06-25"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].startTime").value("09:00"));
    }

    // ========================================================================
    // POST /public/appointments
    // ========================================================================

    @Test
    void bookAppointment_shouldReturnCreated() throws Exception {
        PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                .clinicSlug(SLUG)
                .doctorId(DOCTOR_ID)
                .serviceId(SERVICE_ID)
                .patientName("Rahul Sharma")
                .mobile("9876543210")
                .appointmentDate(LocalDate.now().plusDays(5))
                .slot("10:30")
                .remarks("Checkup")
                .build();

        PublicBookingResponse mockResponse = PublicBookingResponse.builder()
                .clinicId(CLINIC_ID)
                .clinicSlug(SLUG)
                .appointment(AppointmentResponse.builder()
                        .id("apt-1")
                        .clinicId(CLINIC_ID)
                        .startTime(LocalTime.of(10, 30))
                        .endTime(LocalTime.of(11, 0))
                        .status(com.Booking.common.enums.AppointmentStatus.PENDING)
                        .appointmentType(com.Booking.common.enums.AppointmentType.ONLINE_BOOKING)
                        .build())
                .notificationTriggered(true)
                .build();

        when(publicBookingService.bookAppointment(eq(SLUG), any(PublicAppointmentBookingRequest.class)))
                .thenReturn(mockResponse);

        mockMvc.perform(post("/public/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.clinicId").value(CLINIC_ID))
                .andExpect(jsonPath("$.data.appointment.id").value("apt-1"))
                .andExpect(jsonPath("$.data.notificationTriggered").value(true));
    }

    // ========================================================================
    // POST /public/clinics/{slug}/appointments
    // ========================================================================

    @Test
    void bookAppointmentBySlug_shouldReturnCreated() throws Exception {
        // Note: clinicSlug is required in the body for @Valid to pass,
        // but the controller will override it with the path variable anyway.
        PublicAppointmentBookingRequest request = PublicAppointmentBookingRequest.builder()
                .clinicSlug(SLUG)
                .doctorId(DOCTOR_ID)
                .patientName("Rahul Sharma")
                .mobile("9876543210")
                .appointmentDate(LocalDate.now().plusDays(5))
                .slot("14:00")
                .build();

        PublicBookingResponse mockResponse = PublicBookingResponse.builder()
                .clinicId(CLINIC_ID)
                .clinicSlug(SLUG)
                .appointment(AppointmentResponse.builder()
                        .id("apt-2")
                        .clinicId(CLINIC_ID)
                        .build())
                .notificationTriggered(false)
                .build();

        when(publicBookingService.bookAppointment(eq(SLUG), any(PublicAppointmentBookingRequest.class)))
                .thenReturn(mockResponse);

        mockMvc.perform(post("/public/clinics/{slug}/appointments", SLUG)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.appointment.id").value("apt-2"))
                .andExpect(jsonPath("$.data.notificationTriggered").value(false));
    }

    // ========================================================================
    // Validation: POST /public/appointments with invalid body
    // ========================================================================

    @Test
    void bookAppointment_shouldReturn400_whenInvalid() throws Exception {
        // Missing required fields
        String invalidJson = """
                {
                    "doctorId": "",
                    "patientName": "",
                    "mobile": "",
                    "slot": ""
                }
                """;

        mockMvc.perform(post("/public/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest());
    }
}
