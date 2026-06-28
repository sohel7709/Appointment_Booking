package com.Booking.module.whatsapp.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

/**
 * A scheduled follow-up derived from a completed appointment's {@code followUpDays}.
 *
 * <p>Created when an appointment is completed with a follow-up window, then read
 * by the daily cron to fire T-1 and day-of reminders (WhatsApp spec §6.5, §6.6).
 * The {@code reminderSentT1 / reminderSentToday} flags make the cron idempotent
 * so re-runs never double-send.
 */
@Document(collection = "whatsapp_followups")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_followup_date", def = "{'followUpDate': 1}")
public class WhatsAppFollowUp extends Auditable {

    @Id
    private String id;

    private String clinicId;
    private String patientId;
    private String appointmentId;
    private String doctorName;       // denormalized for the message

    private LocalDate followUpDate;

    @Builder.Default
    private boolean reminderSentT1 = false;

    @Builder.Default
    private boolean reminderSentToday = false;
}
