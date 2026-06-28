package com.Booking.module.availability.service;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.availability.dto.DayScheduleDto;
import com.Booking.module.availability.dto.DoctorAvailabilityResponse;
import com.Booking.module.availability.dto.ScheduleSetupRequest;
import com.Booking.module.availability.entity.DaySchedule;
import com.Booking.module.availability.entity.DoctorAvailability;
import com.Booking.module.availability.entity.Session;
import com.Booking.module.availability.repository.DoctorAvailabilityRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Manages a doctor's availability configuration:
 * <ul>
 *   <li>Weekly working-hour schedule (with multiple sessions per day)</li>
 *   <li>Slot duration configuration</li>
 * </ul>
 *
 * <p>Leave and holiday management are handled by {@link LeaveService} and {@link HolidayService}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class DoctorAvailabilityService {

    private static final Set<Integer> VALID_SLOT_DURATIONS = Set.of(15, 30, 45, 60);

    private final DoctorAvailabilityRepository availabilityRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // Setup — create / replace schedule
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Creates or fully replaces the weekly schedule for a doctor.
     * If a record already exists it is overwritten; otherwise a new one is created.
     */
    public DoctorAvailabilityResponse setupSchedule(String clinicId, String doctorId,
                                                     ScheduleSetupRequest request) {
        validateSlotDuration(request.getSlotDurationMinutes());
        validateSchedule(request.getWeeklySchedule());

        DoctorAvailability availability = availabilityRepository
                .findByClinicIdAndDoctorId(clinicId, doctorId)
                .orElseGet(() -> DoctorAvailability.builder()
                        .clinicId(clinicId)
                        .doctorId(doctorId)
                        .build());

        List<DaySchedule> schedule = request.getWeeklySchedule().stream()
                .map(this::toDaySchedule)
                .collect(Collectors.toList());

        availability.setWeeklySchedule(schedule);
        availability.setSlotDurationMinutes(request.getSlotDurationMinutes());

        DoctorAvailability saved = availabilityRepository.save(availability);
        log.info("Schedule set for doctor={}, clinic={}", doctorId, clinicId);
        return toResponse(saved);
    }

    /** Returns the availability configuration for a doctor. */
    public DoctorAvailabilityResponse getSchedule(String clinicId, String doctorId) {
        return toResponse(findOrThrow(clinicId, doctorId));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Internal helpers
    // ─────────────────────────────────────────────────────────────────────────

    DoctorAvailability findOrThrow(String clinicId, String doctorId) {
        return availabilityRepository.findByClinicIdAndDoctorId(clinicId, doctorId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Availability not configured for doctorId=" + doctorId));
    }

    private void validateSlotDuration(int minutes) {
        if (!VALID_SLOT_DURATIONS.contains(minutes)) {
            throw new BadRequestException(
                    "Invalid slot duration: " + minutes + ". Allowed: 15, 30, 45, 60");
        }
    }

    private void validateSchedule(List<DayScheduleDto> schedule) {
        for (DayScheduleDto day : schedule) {
            if (day.isWorking()) {
                if (day.getSessions() == null || day.getSessions().isEmpty()) {
                    // Auto-disable working day with no sessions (frontend may
                    // toggle a day on before sessions are added)
                    log.warn("Working day {} has no sessions — marking as non-working", day.getDayOfWeek());
                    day.setWorking(false);
                }
                for (DayScheduleDto.SessionDto session : day.getSessions()) {
                    if (session.getStartTime() == null || session.getEndTime() == null) {
                        throw new BadRequestException(
                                "Session on " + day.getDayOfWeek() + " must have startTime and endTime");
                    }
                    LocalTime start = LocalTime.parse(session.getStartTime());
                    LocalTime end = LocalTime.parse(session.getEndTime());
                    if (!end.isAfter(start)) {
                        throw new BadRequestException(
                                "Session endTime must be after startTime on " + day.getDayOfWeek());
                    }
                }
            }
        }
    }

    private DaySchedule toDaySchedule(DayScheduleDto dto) {
        List<Session> sessions = dto.getSessions().stream()
                .map(s -> Session.builder()
                        .startTime(LocalTime.parse(s.getStartTime()))
                        .endTime(LocalTime.parse(s.getEndTime()))
                        .build())
                .collect(Collectors.toList());

        return DaySchedule.builder()
                .dayOfWeek(dto.getDayOfWeek())
                .working(dto.isWorking())
                .sessions(dto.isWorking() ? sessions : List.of())
                .build();
    }

    /** Converts entity → response DTO. */
    public DoctorAvailabilityResponse toResponse(DoctorAvailability a) {
        List<DayScheduleDto> schedule = a.getWeeklySchedule().stream()
                .map(this::toDayScheduleDto)
                .collect(Collectors.toList());

        return DoctorAvailabilityResponse.builder()
                .id(a.getId())
                .clinicId(a.getClinicId())
                .doctorId(a.getDoctorId())
                .weeklySchedule(schedule)
                .slotDurationMinutes(a.getSlotDurationMinutes())
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }

    private DayScheduleDto toDayScheduleDto(DaySchedule ds) {
        List<DayScheduleDto.SessionDto> sessionDtos = ds.getSessions().stream()
                .map(s -> DayScheduleDto.SessionDto.builder()
                        .startTime(s.getStartTime().toString())
                        .endTime(s.getEndTime().toString())
                        .build())
                .collect(Collectors.toList());

        return DayScheduleDto.builder()
                .dayOfWeek(ds.getDayOfWeek())
                .working(ds.isWorking())
                .sessions(ds.isWorking() ? sessionDtos : List.of())
                .build();
    }
}
