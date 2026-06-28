package com.Booking.module.publicbooking.dto;

import com.Booking.module.appointment.dto.AppointmentResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Public booking response")
public class PublicBookingResponse {

    private String clinicId;
    private String clinicSlug;
    private AppointmentResponse appointment;
    private boolean notificationTriggered;
}
