package com.Booking.module.availability.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.dto.TimeSlotResponse.SlotStatus;
import com.Booking.module.availability.entity.DaySchedule;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.entity.Session;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;

/**
 * Unit tests for {@link SlotService}.
 * Covers slot generation, overlap marking, and all blocking conditions.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SlotService")
class SlotServiceTest {

    private static final String CLINIC_ID  = "clinic-001";
    private static final String DOCTOR_ID  = "doctor-001";

    @Mock  private DoctorAvailabilityService availabilityService;
    @Mock  private LeaveService             leaveService;
    @Mock  private HolidayService           holidayService;
    @Mock  private AppointmentRepository    appointmentRepository;
    @InjectMocks private SlotService slotService;

    // ── a Monday in the future ──────────────────────────────────────────────
    private LocalDate MONDAY;

    private DoctorAvailability availability;
    private DaySchedule mondaySchedule;

    @BeforeEach
    void setUp() {
        // Find the next Monday from today
        MONDAY = LocalDate.now().with(java.time.temporal.TemporalAdjusters.next(DayOfWeek.MONDAY));

        mondaySchedule = DaySchedule.builder()
                .dayOfWeek(DayOfWeek.MONDAY)
                .working(true)
                .sessions(List.of(
                        Session.builder()
                                .startTime(LocalTime.of(9, 0))
                                .endTime(LocalTime.of(11, 0))
                                .build()
                ))
                .build();

        List<DaySchedule> schedule = new ArrayList<>();
        schedule.add(mondaySchedule);

        availability = DoctorAvailability.builder()
                .id("avail-001")
                .clinicId(CLINIC_ID)
                .doctorId(DOCTOR_ID)
                .weeklySchedule(schedule)
                .slotDurationMinutes(30)
                .build();
    }

    // ══════════════════════════════════════════════════════════════════════
    // Slot generation — happy path
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getSlots() — slot generation")
    class SlotGenerationTests {

        @Test
        @DisplayName("generates correct number of 30-min slots for 09:00–11:00")
        void generate_30min_slots() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            eq(CLINIC_ID), eq(DOCTOR_ID), eq(MONDAY), eq(AppointmentStatus.CANCELLED)))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            // 09:00–09:30, 09:30–10:00, 10:00–10:30, 10:30–11:00 = 4 slots
            assertThat(slots).hasSize(4);
            assertThat(slots.get(0).getStartTime()).isEqualTo(LocalTime.of(9, 0));
            assertThat(slots.get(0).getEndTime()).isEqualTo(LocalTime.of(9, 30));
            assertThat(slots.get(3).getStartTime()).isEqualTo(LocalTime.of(10, 30));
            assertThat(slots.get(3).getEndTime()).isEqualTo(LocalTime.of(11, 0));
        }

        @Test
        @DisplayName("all generated slots are initially AVAILABLE")
        void all_slots_available_when_no_bookings() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            eq(CLINIC_ID), eq(DOCTOR_ID), eq(MONDAY), eq(AppointmentStatus.CANCELLED)))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).allMatch(s -> s.getStatus() == SlotStatus.AVAILABLE);
        }

        @Test
        @DisplayName("generates 8 slots for 15-min duration over a 2-hour window")
        void generate_15min_slots() {
            availability.setSlotDurationMinutes(15);
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            eq(CLINIC_ID), eq(DOCTOR_ID), eq(MONDAY), eq(AppointmentStatus.CANCELLED)))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).hasSize(8); // 2 hours / 15 min = 8
        }

        @Test
        @DisplayName("generates 2 slots for 60-min duration over a 2-hour window")
        void generate_60min_slots() {
            availability.setSlotDurationMinutes(60);
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            eq(CLINIC_ID), eq(DOCTOR_ID), eq(MONDAY), eq(AppointmentStatus.CANCELLED)))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).hasSize(2);
        }

        @Test
        @DisplayName("generates slots across multiple sessions")
        void multipleSessions_generatesSlotsForAll() {
            // Add a second session: 14:00-16:00
            mondaySchedule.getSessions().add(
                    Session.builder()
                            .startTime(LocalTime.of(14, 0))
                            .endTime(LocalTime.of(16, 0))
                            .build());

            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            eq(CLINIC_ID), eq(DOCTOR_ID), eq(MONDAY), eq(AppointmentStatus.CANCELLED)))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            // 4 slots from 09:00-11:00 + 4 slots from 14:00-16:00 = 8 slots
            assertThat(slots).hasSize(8);
            assertThat(slots.get(0).getStartTime()).isEqualTo(LocalTime.of(9, 0));
            assertThat(slots.get(4).getStartTime()).isEqualTo(LocalTime.of(14, 0));
            assertThat(slots.get(7).getStartTime()).isEqualTo(LocalTime.of(15, 30));
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // Overlap marking
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getSlots() — overlap / BOOKED marking")
    class OverlapTests {

        @Test
        @DisplayName("marks slot as BOOKED when appointment exactly occupies it")
        void exactMatch_markedBooked() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            Appointment appt = Appointment.builder()
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(9, 30))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(appt));

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots.get(0).getStatus()).isEqualTo(SlotStatus.BOOKED);
            assertThat(slots.get(1).getStatus()).isEqualTo(SlotStatus.AVAILABLE);
        }

        @Test
        @DisplayName("marks slot BOOKED when appointment partially overlaps it")
        void partialOverlap_markedBooked() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            // 09:15–09:45 spans both 09:00-09:30 and 09:30-10:00 slots
            Appointment appt = Appointment.builder()
                    .startTime(LocalTime.of(9, 15))
                    .endTime(LocalTime.of(9, 45))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(appt));

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots.get(0).getStatus()).isEqualTo(SlotStatus.BOOKED); // 09:00–09:30
            assertThat(slots.get(1).getStatus()).isEqualTo(SlotStatus.BOOKED); // 09:30–10:00
            assertThat(slots.get(2).getStatus()).isEqualTo(SlotStatus.AVAILABLE);
        }

        @Test
        @DisplayName("adjacent appointments do not mark adjacent slot as BOOKED")
        void adjacentAppointment_doesNotOverlap() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            // appointment ends exactly when the next slot starts — no overlap
            Appointment appt = Appointment.builder()
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(9, 30))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(appt));

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots.get(1).getStatus()).isEqualTo(SlotStatus.AVAILABLE); // 09:30–10:00 is free
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // Blocking conditions
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getSlots() — blocking conditions")
    class BlockingTests {

        @Test
        @DisplayName("returns empty list when doctor is not working on that day")
        void nonWorkingDay_returnsEmpty() {
            // Monday schedule is working=false
            mondaySchedule.setWorking(false);
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).isEmpty();
        }

        @Test
        @DisplayName("returns empty list when date has no schedule entry")
        void noScheduleEntry_returnsEmpty() {
            // Remove all schedule entries
            availability.getWeeklySchedule().clear();
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).isEmpty();
        }

        @Test
        @DisplayName("returns empty list when date is a clinic holiday")
        void holiday_returnsEmpty() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(true);

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).isEmpty();
        }

        @Test
        @DisplayName("returns empty list when doctor is on leave")
        void onLeave_returnsEmpty() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(true);

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).isEmpty();
        }

        @Test
        @DisplayName("returns slots when doctor is not on leave")
        void notOnLeave_returnsSlots() {
            given(availabilityService.findOrThrow(CLINIC_ID, DOCTOR_ID)).willReturn(availability);
            given(holidayService.isHoliday(CLINIC_ID, MONDAY)).willReturn(false);
            given(leaveService.isOnLeave(CLINIC_ID, DOCTOR_ID, MONDAY)).willReturn(false);
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of());

            List<TimeSlotResponse> slots = slotService.getSlots(CLINIC_ID, DOCTOR_ID, MONDAY);

            assertThat(slots).hasSize(4);
        }

        @Test
        @DisplayName("throws BadRequestException for a past date")
        void pastDate_throws() {
            LocalDate yesterday = LocalDate.now().minusDays(1);

            assertThatThrownBy(() -> slotService.getSlots(CLINIC_ID, DOCTOR_ID, yesterday))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("future");
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // isSlotAvailable
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("isSlotAvailable()")
    class IsSlotAvailableTests {

        @Test
        @DisplayName("returns true when no existing appointments")
        void noAppointments_slotAvailable() {
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of());

            boolean available = slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, MONDAY,
                    LocalTime.of(9, 0), LocalTime.of(9, 30));

            assertThat(available).isTrue();
        }

        @Test
        @DisplayName("returns false when appointment overlaps the slot")
        void overlappingAppointment_slotNotAvailable() {
            Appointment booked = Appointment.builder()
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(9, 30))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(booked));

            boolean available = slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, MONDAY,
                    LocalTime.of(9, 0), LocalTime.of(9, 30));

            assertThat(available).isFalse();
        }

        @Test
        @DisplayName("returns false when proposed slot partially overlaps an appointment")
        void partialOverlap_slotNotAvailable() {
            Appointment booked = Appointment.builder()
                    .startTime(LocalTime.of(9, 15))
                    .endTime(LocalTime.of(9, 45))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(booked));

            boolean available = slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, MONDAY,
                    LocalTime.of(9, 0), LocalTime.of(9, 30));

            assertThat(available).isFalse();
        }

        @Test
        @DisplayName("returns true for non-overlapping adjacent appointment")
        void adjacentAppointment_slotAvailable() {
            Appointment booked = Appointment.builder()
                    .startTime(LocalTime.of(9, 30))
                    .endTime(LocalTime.of(10, 0))
                    .build();
            given(appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            any(), any(), any(), any()))
                    .willReturn(List.of(booked));

            // Slot 09:00–09:30 is adjacent, not overlapping
            boolean available = slotService.isSlotAvailable(CLINIC_ID, DOCTOR_ID, MONDAY,
                    LocalTime.of(9, 0), LocalTime.of(9, 30));

            assertThat(available).isTrue();
        }
    }
}
