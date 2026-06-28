package com.Booking.module.admin.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Super Admin Dashboard Metrics")
public class AdminDashboardResponse {
    private long totalClinics;
    private long activeClinics;
    private long trialClinics;
    private long suspendedClinics;
    private long totalUsers;
    private long todayAppointments;
}
