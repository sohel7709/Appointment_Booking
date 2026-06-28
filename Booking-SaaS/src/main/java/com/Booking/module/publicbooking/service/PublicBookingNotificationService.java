package com.Booking.module.publicbooking.service;

import com.Booking.module.appointment.dto.AppointmentResponse;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.publicbooking.dto.PublicAppointmentBookingRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class PublicBookingNotificationService {

    public boolean appointmentBooked(
            Clinic clinic,
            AppointmentResponse appointment,
            PublicAppointmentBookingRequest request
    ) {
        log.info("Notification trigger: public appointment booked. clinic={}, appointment={}, patientMobile={}",
                clinic.getId(), appointment.getId(), request.getMobile());
        return true;
    }
}
