package com.Booking.module.availability.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.dto.DoctorScheduleResponse;
import com.Booking.module.availability.dto.DoctorScheduleResponse.AppointmentInfo;
import com.Booking.module.availability.dto.DoctorScheduleResponse.DailyScheduleEntry;
import com.Booking.module.availability.dto.DoctorScheduleResponse.SessionInfo;
import com.Booking.module.availability.entity.ClinicHoliday;
import com.Booking.module.availability.entity.DaySchedule;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.entity.DoctorLeave;
import com.Booking.module.availability.entity.Session;
import com.Booking.module.availability.repository.ClinicHolidayRepository;
import com.Booking.module.availability.repository.DoctorAvailabilityRepository;
import com.Booking.module.availability.repository.DoctorLeaveRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Service that provides a combined calendar view for a doctor,
 * merging weekly availability, holidays, leaves, and booked appointments
 * into a single response for a date range.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ScheduleService {

    private final DoctorAvailabilityRepository availabilityRepository;
    private final DoctorLeaveRepository        leaveRepository;
    private final ClinicHolidayRepository      holidayRepository;
    private final AppointmentRepository        appointmentRepository;

    /**
     * Builds a combined calendar view for a doctor over a date range.
     *
     * @param clinicId  the clinic scope
     * @param doctorId  the doctor's user-id
     * @param startDate start of the range (inclusive)
     * @param endDate   end of the range (inclusive)
     * @return a {@link DoctorScheduleResponse} with per-day entries
     */
    public DoctorScheduleResponse getSchedule(String clinicId, String doctorId,
                                               LocalDate startDate, LocalDate endDate) {

        // 1. Load the doctor's availability config (weekly schedule)
        DoctorAvailability availability = availabilityRepository
                .findByClinicIdAndDoctorId(clinicId, doctorId)
                .orElse(null);

        // 2. Load all leaves for the doctor that overlap the range
        List<DoctorLeave> leaves = leaveRepository
                .findByClinicIdAndDoctorIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                        clinicId, doctorId, endDate, startDate);

        // 3. Load all clinic holidays in the range
        List<ClinicHoliday> holidays = holidayRepository
                .findByClinicIdAndHolidayDateGreaterThanEqualOrderByHolidayDateAsc(clinicId, startDate)
                .stream()
                .filter(h -> !h.getHolidayDate().isAfter(endDate))
                .collect(Collectors.toList());

        // 4. Load all non-cancelled appointments for the doctor in the range
        List<Appointment> appointments = appointmentRepository
                .findByClinicIdAndDoctorIdAndAppointmentDateGreaterThanEqualAndDeletedFalseAndStatusNot(
                        clinicId, doctorId, startDate, AppointmentStatus.CANCELLED)
                .stream()
                .filter(a -> !a.getAppointmentDate().isAfter(endDate))
                .collect(Collectors.toList());

        // Index leaves by date for quick lookup
        Set<LocalDate> leaveDates = leaves.stream()
                .flatMap(l -> datesInRange(l.getStartDate(), l.getEndDate()))
                .collect(Collectors.toSet());

        // Map leave reason by date (take the first matching leave's reason)
        Map<LocalDate, String> leaveReasons = leaves.stream()
                .flatMap(l -> datesInRange(l.getStartDate(), l.getEndDate())
                        .map(d -> Map.entry(d, l.getReason())))
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        Map.Entry::getValue,
                        (r1, r2) -> r1 != null ? r1 : r2));

        // Index holidays by date
        Set<LocalDate> holidayDates = holidays.stream()
                .map(ClinicHoliday::getHolidayDate)
                .collect(Collectors.toSet());

        // Index appointments by date
        Map<LocalDate, List<Appointment>> appointmentsByDate = appointments.stream()
                .collect(Collectors.groupingBy(Appointment::getAppointmentDate));

        // 5. Build daily entries for each date in the range
        List<DailyScheduleEntry> days = new ArrayList<>();
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            final LocalDate currentDate = cursor;
            DaySchedule daySchedule = null;
            if (availability != null) {
                daySchedule = availability.getWeeklySchedule().stream()
                        .filter(d -> d.getDayOfWeek() == currentDate.getDayOfWeek())
                        .findFirst()
                        .orElse(null);
            }

            boolean isWorkingDay = daySchedule != null && daySchedule.isWorking();
            boolean isHoliday = holidayDates.contains(cursor);
            boolean isOnLeave = leaveDates.contains(cursor);

            // Build session info
            List<SessionInfo> sessions = new ArrayList<>();
            if (isWorkingDay && daySchedule != null && daySchedule.getSessions() != null) {
                for (Session session : daySchedule.getSessions()) {
                    sessions.add(SessionInfo.builder()
                            .startTime(session.getStartTime())
                            .endTime(session.getEndTime())
                            .build());
                }
            }

            // Build appointment info
            List<AppointmentInfo> appointmentInfos = new ArrayList<>();
            List<Appointment> dayAppointments = appointmentsByDate.getOrDefault(cursor, List.of());
            for (Appointment appt : dayAppointments) {
                appointmentInfos.add(AppointmentInfo.builder()
                        .id(appt.getId())
                        .patientName(appt.getPatientName())
                        .serviceName(appt.getServiceName())
                        .startTime(appt.getStartTime())
                        .endTime(appt.getEndTime())
                        .status(appt.getStatus().name())
                        .build());
            }
            // Sort appointments by start time
            appointmentInfos.sort(Comparator.comparing(AppointmentInfo::getStartTime));

            days.add(DailyScheduleEntry.builder()
                    .date(cursor)
                    .dayOfWeek(cursor.getDayOfWeek().getValue() % 7)
                    .isWorkingDay(isWorkingDay)
                    .isHoliday(isHoliday)
                    .isOnLeave(isOnLeave)
                    .leaveReason(leaveReasons.get(cursor))
                    .sessions(sessions)
                    .appointments(appointmentInfos)
                    .build());

            cursor = cursor.plusDays(1);
        }

        return DoctorScheduleResponse.builder()
                .doctorId(doctorId)
                .clinicId(clinicId)
                .startDate(startDate)
                .endDate(endDate)
                .days(days)
                .build();
    }

    /**
     * Returns a stream of dates in the inclusive range [start, end].
     */
    private Stream<LocalDate> datesInRange(LocalDate start, LocalDate end) {
        List<LocalDate> dates = new ArrayList<>();
        LocalDate cursor = start;
        while (!cursor.isAfter(end)) {
            dates.add(cursor);
            cursor = cursor.plusDays(1);
        }
        return dates.stream();
    }
}
