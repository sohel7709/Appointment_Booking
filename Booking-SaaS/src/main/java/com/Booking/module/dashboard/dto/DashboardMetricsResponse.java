package com.Booking.module.dashboard.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Clinic dashboard metrics")
public class DashboardMetricsResponse {

    @Schema(description = "Clinic ID")
    private String clinicId;

    @Schema(description = "Metric date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate date;

    @Schema(description = "Appointments scheduled for the metric date")
    private long todaysAppointments;

    @Schema(description = "Total pending appointments")
    private long pending;

    @Schema(description = "Total completed appointments")
    private long completed;

    @Schema(description = "Total cancelled appointments")
    private long cancelled;

    @Schema(description = "Total active patients")
    private long totalPatients;
}
