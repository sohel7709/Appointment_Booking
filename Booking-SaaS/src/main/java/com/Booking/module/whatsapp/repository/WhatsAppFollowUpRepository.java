package com.Booking.module.whatsapp.repository;

import com.Booking.module.whatsapp.entity.WhatsAppFollowUp;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface WhatsAppFollowUpRepository extends MongoRepository<WhatsAppFollowUp, String> {

    /** Day-of reminders: due today and not yet sent. */
    List<WhatsAppFollowUp> findByFollowUpDateAndReminderSentTodayFalse(LocalDate date);

    /** T-1 reminders: due tomorrow and T-1 not yet sent. */
    List<WhatsAppFollowUp> findByFollowUpDateAndReminderSentT1False(LocalDate date);
}
