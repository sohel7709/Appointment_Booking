package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/** Full availability configuration for a doctor — returned by the schedule APIs. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Doctor availability configuration response")
public class DoctorAvailabilityResponse {

    private String id;
    private String clinicId;
    private String doctorId;

    @Schema(description = "Weekly working hours (one entry per configured day)")
    private List<DayScheduleDto> weeklySchedule;

    @Schema(description = "Duration of each slot in minutes", example = "30")
    private int slotDurationMinutes;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}
