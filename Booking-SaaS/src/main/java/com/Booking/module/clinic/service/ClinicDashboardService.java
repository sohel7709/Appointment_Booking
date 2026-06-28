package com.Booking.module.clinic.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.enums.Role;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.clinic.dto.ClinicDashboardResponse;
import com.Booking.module.patient.repository.PatientRepository;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ClinicDashboardService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    public ClinicDashboardResponse getDashboardMetrics(String clinicId) {
        LocalDate today = LocalDate.now();

        return ClinicDashboardResponse.builder()
                .todayAppointments(appointmentRepository.countByClinicIdAndAppointmentDateAndDeletedFalse(clinicId, today))
                .pendingAppointments(appointmentRepository.countByClinicIdAndStatusAndDeletedFalse(clinicId, AppointmentStatus.PENDING))
                .completedAppointments(appointmentRepository.countByClinicIdAndStatusAndDeletedFalse(clinicId, AppointmentStatus.COMPLETED))
                .cancelledAppointments(appointmentRepository.countByClinicIdAndStatusAndDeletedFalse(clinicId, AppointmentStatus.CANCELLED))
                .totalPatients(patientRepository.countByClinicIdAndDeletedFalse(clinicId))
                .totalDoctors(userRepository.countByClinicIdAndRoleAndDeletedFalse(clinicId, Role.DOCTOR))
                .recentAppointments(appointmentRepository.findTop5ByClinicIdAndDeletedFalseOrderByCreatedAtDesc(clinicId)
                        .stream().map(a -> Map.<String, Object>of(
                                "id", a.getId(),
                                "patientName", a.getPatientName(),
                                "doctorName", a.getDoctorName(),
                                "serviceName", a.getServiceName(),
                                "date", a.getAppointmentDate(),
                                "time", a.getStartTime(),
                                "status", a.getStatus()
                        )).collect(Collectors.toList()))
                .upcomingSchedule(appointmentRepository.findTop5ByClinicIdAndAppointmentDateGreaterThanEqualAndDeletedFalseOrderByAppointmentDateAscStartTimeAsc(clinicId, today)
                        .stream().map(a -> Map.<String, Object>of(
                                "id", a.getId(),
                                "patientName", a.getPatientName(),
                                "time", a.getStartTime(),
                                "date", a.getAppointmentDate(),
                                "status", a.getStatus()
                        )).collect(Collectors.toList()))
                .recentPatients(patientRepository.findTop5ByClinicIdAndDeletedFalseOrderByCreatedAtDesc(clinicId)
                        .stream().map(p -> Map.<String, Object>of(
                                "id", p.getId(),
                                "name", p.getName(),
                                "mobile", p.getMobile(),
                                "createdAt", p.getCreatedAt()
                        )).collect(Collectors.toList()))
                .build();
    }
}
