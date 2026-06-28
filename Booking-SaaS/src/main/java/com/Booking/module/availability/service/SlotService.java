package com.Booking.module.availability.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.dto.TimeSlotResponse;
import com.Booking.module.availability.dto.TimeSlotResponse.SlotStatus;
import com.Booking.module.availability.entity.DaySchedule;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.entity.Session;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Slot Engine — generates available time-slots for a doctor on a given date.
 *
 * <h3>Algorithm:</h3>
 * <ol>
 *   <li>Load the doctor's {@link DoctorAvailability} record.</li>
 *   <li>Resolve the {@link DaySchedule} for the requested date's day-of-week.</li>
 *   <li>Short-circuit if the doctor is not working — returning an empty list.</li>
 *   <li>Check if the date is a clinic holiday via {@link HolidayService}.</li>
 *   <li>Check if the doctor is on leave via {@link LeaveService}.</li>
 *   <li>Generate slots from each session's {@code startTime} to {@code endTime}
 *       at {@code slotDurationMinutes} intervals.</li>
 *   <li>Load existing non-cancelled appointments for (clinic, doctor, date).</li>
 *   <li>Mark any slot that overlaps a booked appointment as {@code BOOKED}.</li>
 * </ol>
 *
 * <h3>Overlap rule:</h3>
 * A slot [A, B) overlaps an appointment [X, Y) when A < Y AND B > X.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SlotService {

    private final DoctorAvailabilityService availabilityService;
    private final LeaveService             leaveService;
    private final HolidayService           holidayService;
    private final AppointmentRepository    appointmentRepository;

    /**
     * Returns all generated time-slots for the given (clinic, doctor, date) triple.
     *
     * @param clinicId  the clinic scope
     * @param doctorId  the doctor's user-id
     * @param date      the calendar date to generate slots for
     * @return ordered list of {@link TimeSlotResponse} objects
     * @throws ResourceNotFoundException if no availability is configured for the doctor
     * @throws BadRequestException       if the requested date is in the past
     */
    public List<TimeSlotResponse> getSlots(String clinicId, String doctorId, LocalDate date) {

        if (date.isBefore(LocalDate.now())) {
            throw new BadRequestException("Slot queries are only allowed for today or future dates");
        }

        DoctorAvailability availability = availabilityService.findOrThrow(clinicId, doctorId);

        // ── 1. Resolve working hours for the day ─────────────────────────────
        DaySchedule daySchedule = availability.getWeeklySchedule().stream()
                .filter(d -> d.getDayOfWeek() == date.getDayOfWeek())
                .findFirst()
                .orElse(null);

        if (daySchedule == null || !daySchedule.isWorking()) {
            log.debug("Doctor {} is not working on {}", doctorId, date.getDayOfWeek());
            return List.of();
        }

        // ── 2. Check clinic holiday ───────────────────────────────────────────
        if (holidayService.isHoliday(clinicId, date)) {
            log.debug("Date {} is a clinic holiday — no slots", date);
            return List.of();
        }

        // ── 3. Check doctor leave ─────────────────────────────────────────────
        if (leaveService.isOnLeave(clinicId, doctorId, date)) {
            log.debug("Doctor {} is on leave on {}", doctorId, date);
            return List.of();
        }

        // ── 4. Generate raw slots from all sessions ───────────────────────────
        List<TimeSlotResponse> slots = new ArrayList<>();
        for (Session session : daySchedule.getSessions()) {
            slots.addAll(generateSlots(
                    session.getStartTime(),
                    session.getEndTime(),
                    availability.getSlotDurationMinutes()));
        }

        // Sort slots by start time across all sessions
        slots.sort(Comparator.comparing(TimeSlotResponse::getStartTime));

        // ── 5. Load booked appointments and mark overlapping slots ────────────
        List<Appointment> booked = appointmentRepository
                .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                        clinicId, doctorId, date, AppointmentStatus.CANCELLED);

        markBookedSlots(slots, booked);

        log.debug("Generated {} slots for doctor={} on {}", slots.size(), doctorId, date);
        return slots;
    }

    /**
     * Validates whether a proposed appointment slot is free (no overlap).
     * Used by the appointment module before persisting a booking.
     *
     * @return {@code true} if the slot is free
     */
    public boolean isSlotAvailable(String clinicId, String doctorId, LocalDate date,
                                    LocalTime startTime, LocalTime endTime) {
        List<Appointment> booked = appointmentRepository
                .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                        clinicId, doctorId, date, AppointmentStatus.CANCELLED);

        return booked.stream().noneMatch(a -> overlaps(startTime, endTime, a.getStartTime(), a.getEndTime()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    /** Generates sequential slots from [start, end) in steps of durationMinutes. */
    private List<TimeSlotResponse> generateSlots(LocalTime start, LocalTime end, int durationMinutes) {
        // BUG-004 fix: guard against zero/negative duration which would cause an infinite loop
        if (durationMinutes <= 0) {
            throw new BadRequestException("Slot duration must be a positive number of minutes");
        }
        List<TimeSlotResponse> slots = new ArrayList<>();
        LocalTime cursor = start;
        while (cursor.plusMinutes(durationMinutes).compareTo(end) <= 0) {
            slots.add(TimeSlotResponse.builder()
                    .startTime(cursor)
                    .endTime(cursor.plusMinutes(durationMinutes))
                    .status(SlotStatus.AVAILABLE)
                    .build());
            cursor = cursor.plusMinutes(durationMinutes);
        }
        return slots;
    }

    /** Marks slots that overlap at least one booked appointment as BOOKED. */
    private void markBookedSlots(List<TimeSlotResponse> slots, List<Appointment> appointments) {
        for (TimeSlotResponse slot : slots) {
            boolean taken = appointments.stream()
                    .anyMatch(a -> overlaps(slot.getStartTime(), slot.getEndTime(),
                            a.getStartTime(), a.getEndTime()));
            if (taken) {
                slot.setStatus(SlotStatus.BOOKED);
            }
        }
    }

    /**
     * Interval overlap: [a,b) overlaps [x,y) iff a < y AND b > x.
     * Public so AppointmentService can reuse the same rule for the post-save race guard.
     */
    public boolean overlaps(LocalTime aStart, LocalTime aEnd,
                            LocalTime xStart, LocalTime xEnd) {
        return aStart.isBefore(xEnd) && aEnd.isAfter(xStart);
    }
}
