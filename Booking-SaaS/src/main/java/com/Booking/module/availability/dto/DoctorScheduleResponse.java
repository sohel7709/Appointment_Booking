package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Combined calendar view response — merges availability, leave, and bookings
 * for a doctor on a given date range.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Combined doctor schedule for a date range")
public class DoctorScheduleResponse {

    @Schema(description = "Doctor ID")
    private String doctorId;

    @Schema(description = "Clinic ID")
    private String clinicId;

    @Schema(description = "Start date of the schedule range (inclusive)")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

    @Schema(description = "End date of the schedule range (inclusive)")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate endDate;

    @Schema(description = "Daily schedule entries for the date range")
    private List<DailyScheduleEntry> days;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Schedule for a single day")
    public static class DailyScheduleEntry {

        @Schema(description = "The calendar date")
        @JsonFormat(pattern = "yyyy-MM-dd")
        private LocalDate date;

        @Schema(description = "Day of week (0=Sunday, 1=Monday ... 6=Saturday)")
        private int dayOfWeek;

        @Schema(description = "Whether the doctor is working on this day per weekly schedule")
        private boolean isWorkingDay;

        @Schema(description = "Whether the date is a clinic holiday")
        private boolean isHoliday;

        @Schema(description = "Whether the doctor is on leave on this date")
        private boolean isOnLeave;

        @Schema(description = "Leave reason if on leave")
        private String leaveReason;

        @Schema(description = "Working sessions for this day (empty if not working)")
        private List<SessionInfo> sessions;

        @Schema(description = "Booked appointments for this day")
        private List<AppointmentInfo> appointments;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Working session info")
    public static class SessionInfo {

        @Schema(description = "Session start time", example = "09:00")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime startTime;

        @Schema(description = "Session end time", example = "12:00")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime endTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Appointment info for calendar view")
    public static class AppointmentInfo {

        @Schema(description = "Appointment ID")
        private String id;

        @Schema(description = "Patient name")
        private String patientName;

        @Schema(description = "Service name")
        private String serviceName;

        @Schema(description = "Appointment start time")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime startTime;

        @Schema(description = "Appointment end time")
        @JsonFormat(pattern = "HH:mm")
        private LocalTime endTime;

        @Schema(description = "Appointment status")
        private String status;
    }
}
