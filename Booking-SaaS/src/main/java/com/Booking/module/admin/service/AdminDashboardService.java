package com.Booking.module.admin.service;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.module.admin.dto.AdminDashboardResponse;
import com.Booking.module.appointment.repository.AppointmentRepository;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {

    private final ClinicRepository clinicRepository;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;

    public AdminDashboardResponse getDashboardMetrics() {
        return AdminDashboardResponse.builder()
                .totalClinics(clinicRepository.countByDeletedFalse())
                .activeClinics(clinicRepository.countByStatusAndDeletedFalse(ClinicStatus.ACTIVE))
                .trialClinics(clinicRepository.countByStatusAndDeletedFalse(ClinicStatus.TRIAL))
                .suspendedClinics(clinicRepository.countByStatusAndDeletedFalse(ClinicStatus.SUSPENDED))
                .totalUsers(userRepository.countByDeletedFalse())
                .todayAppointments(appointmentRepository.countByAppointmentDateAndDeletedFalse(LocalDate.now()))
                .build();
    }
}
