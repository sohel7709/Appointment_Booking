package com.Booking.module.availability.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.appointment.entity.Appointment;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.availability.dto.LeaveConflictResponse;
import com.Booking.module.availability.dto.LeaveConflictResponse.ConflictingAppointment;
import com.Booking.module.availability.dto.LeaveRequest;
import com.Booking.module.availability.dto.LeaveResponse;
import com.Booking.module.availability.entity.DoctorLeave;
import com.Booking.module.availability.repository.DoctorLeaveRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Manages doctor leave entries in the {@code doctor_leaves} collection.
 *
 * <p>Supports single-day and multi-day leave periods.
 * A doctor is unavailable on every date within [{@code startDate}, {@code endDate}].
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LeaveService {

    private final DoctorLeaveRepository leaveRepository;
    private final AppointmentRepository appointmentRepository;

    /**
     * Creates a new leave entry for a doctor.
     */
    public LeaveResponse createLeave(String clinicId, String doctorId, LeaveRequest request) {
        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new BadRequestException("Leave end date must not be before start date");
        }

        // Check for duplicate leave range
        List<DoctorLeave> overlapping = leaveRepository
                .findByClinicIdAndDoctorIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                        clinicId, doctorId, request.getEndDate(), request.getStartDate());
        if (!overlapping.isEmpty()) {
            throw new BadRequestException("Leave already exists for the given date range");
        }

        DoctorLeave leave = DoctorLeave.builder()
                .clinicId(clinicId)
                .doctorId(doctorId)
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .reason(request.getReason())
                .build();

        DoctorLeave saved = leaveRepository.save(leave);
        log.info("Leave created for doctor={}, clinic={}, range={} to {}",
                doctorId, clinicId, request.getStartDate(), request.getEndDate());
        return toResponse(saved);
    }

    /**
     * Checks for conflicting appointments in the leave date range.
     * Returns details of all non-cancelled appointments that fall within
     * the leave period, so the frontend can display a warning modal.
     *
     * @param clinicId  the clinic scope
     * @param doctorId  the doctor's user-id
     * @param startDate leave start date (inclusive)
     * @param endDate   leave end date (inclusive)
     * @return a {@link LeaveConflictResponse} with conflict details
     */
    public LeaveConflictResponse checkConflicts(String clinicId, String doctorId,
                                                  LocalDate startDate, LocalDate endDate) {
        List<ConflictingAppointment> conflicts = new ArrayList<>();

        // Iterate through each date in the leave range and find appointments
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            List<Appointment> dayAppointments = appointmentRepository
                    .findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
                            clinicId, doctorId, cursor, AppointmentStatus.CANCELLED);

            for (Appointment appt : dayAppointments) {
                conflicts.add(ConflictingAppointment.builder()
                        .appointmentId(appt.getId())
                        .patientName(appt.getPatientName())
                        .date(appt.getAppointmentDate())
                        .startTime(appt.getStartTime())
                        .endTime(appt.getEndTime())
                        .status(appt.getStatus().name())
                        .build());
            }
            cursor = cursor.plusDays(1);
        }

        boolean hasConflicts = !conflicts.isEmpty();
        String message = hasConflicts
                ? "There are " + conflicts.size() + " existing appointment(s) in the leave date range. "
                  + "Please review and reschedule or cancel them before proceeding."
                : "No conflicting appointments found in the leave date range.";

        return LeaveConflictResponse.builder()
                .hasConflicts(hasConflicts)
                .conflictCount(conflicts.size())
                .conflictingAppointments(conflicts)
                .message(message)
                .build();
    }

    /**
     * Returns all leave entries for a doctor.
     */
    public List<LeaveResponse> getLeaves(String clinicId, String doctorId) {
        return leaveRepository.findByClinicIdAndDoctorId(clinicId, doctorId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    /**
     * Deletes a leave entry by its ID.
     */
    public void deleteLeave(String clinicId, String leaveId) {
        DoctorLeave leave = leaveRepository.findByIdAndClinicId(leaveId, clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave not found with id: " + leaveId));
        leaveRepository.delete(leave);
        log.info("Leave deleted: id={}, clinic={}", leaveId, clinicId);
    }

    /**
     * Checks if a doctor is on leave on a specific date.
     */
    public boolean isOnLeave(String clinicId, String doctorId, LocalDate date) {
        return !leaveRepository.findByClinicIdAndDoctorIdOnDate(clinicId, doctorId, date).isEmpty();
    }

    private LeaveResponse toResponse(DoctorLeave leave) {
        return LeaveResponse.builder()
                .id(leave.getId())
                .doctorId(leave.getDoctorId())
                .startDate(leave.getStartDate())
                .endDate(leave.getEndDate())
                .reason(leave.getReason())
                .status("approved")
                .createdAt(leave.getCreatedAt())
                .build();
    }
}
