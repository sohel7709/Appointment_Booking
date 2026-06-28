package com.Booking.module.appointment.mapper;

import com.Booking.common.enums.AppointmentType;
import com.Booking.module.appointment.dto.AppointmentRequest;
import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.appointment.entity.Appointment;
import org.springframework.stereotype.Component;

/**
 * Maps between {@link Appointment} entity and its DTOs.
 * Plain Spring component — no MapStruct dependency required.
 */
@Component
public class AppointmentMapper {

    /**
     * Converts {@link AppointmentRequest} into a new {@link Appointment} entity.
     * clinicId, doctorName, patientName, serviceName, durationMinutes,
     * status, and audit fields are set by the service layer.
     */
    public Appointment toEntity(AppointmentRequest request) {
        return Appointment.builder()
                .patientId(request.getPatientId())
                .doctorId(request.getDoctorId())
                .serviceId(request.getServiceId())
                .appointmentType(request.getAppointmentType() != null
                        ? request.getAppointmentType()
                        : AppointmentType.ONLINE_BOOKING)
                .appointmentDate(request.getAppointmentDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .remarks(request.getRemarks())
                .build();
    }

    /**
     * Converts an {@link Appointment} entity into a {@link AppointmentResponse} DTO.
     */
    public AppointmentResponse toResponse(Appointment appointment) {
        return AppointmentResponse.builder()
                .id(appointment.getId())
                .bookingReference(appointment.getBookingReference())
                .clinicId(appointment.getClinicId())
                .patientId(appointment.getPatientId())
                .patientName(appointment.getPatientName())
                .doctorId(appointment.getDoctorId())
                .doctorName(appointment.getDoctorName())
                .serviceId(appointment.getServiceId())
                .serviceName(appointment.getServiceName())
                .appointmentType(appointment.getAppointmentType())
                .appointmentDate(appointment.getAppointmentDate())
                .startTime(appointment.getStartTime())
                .endTime(appointment.getEndTime())
                .durationMinutes(appointment.getDurationMinutes())
                .status(appointment.getStatus())
                .remarks(appointment.getRemarks())
                .cancellationReason(appointment.getCancellationReason())
                .diagnosis(appointment.getDiagnosis())
                .treatment(appointment.getTreatment())
                .followUpDays(appointment.getFollowUpDays())
                .createdAt(appointment.getCreatedAt())
                .updatedAt(appointment.getUpdatedAt())
                .build();
    }
}