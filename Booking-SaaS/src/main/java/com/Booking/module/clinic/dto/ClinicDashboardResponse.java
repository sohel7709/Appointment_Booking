package com.Booking.module.clinic.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Clinic Admin Dashboard Metrics")
public class ClinicDashboardResponse {
    private long todayAppointments;
    private long pendingAppointments;
    private long completedAppointments;
    private long cancelledAppointments;
    private long totalPatients;
    private long totalDoctors;
    
    private List<Map<String, Object>> recentAppointments;
    private List<Map<String, Object>> upcomingSchedule;
    private List<Map<String, Object>> recentPatients;
}
