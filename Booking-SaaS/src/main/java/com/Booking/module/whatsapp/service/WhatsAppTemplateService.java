package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.whatsapp.entity.WhatsAppTemplate;
import com.Booking.module.whatsapp.repository.WhatsAppTemplateRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/**
 * Owns the notification-type → approved-template mapping (WhatsApp spec §4.2).
 * Seeds illustrative defaults on startup so the pipeline is usable before real
 * Meta template ids are configured; admins replace {@code providerTemplateId}
 * with the approved values once Meta clears them.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsAppTemplateService {

    private final WhatsAppTemplateRepository templateRepository;

    public Optional<WhatsAppTemplate> getActiveTemplate(WhatsAppNotificationType type) {
        return templateRepository.findByType(type).filter(WhatsAppTemplate::isActive);
    }

    /** Seed default placeholder templates for any type that has none yet. */
    @PostConstruct
    public void seedDefaults() {
        seed(WhatsAppNotificationType.BOOKING_CONFIRMATION, "booking_confirmation_v1",
                List.of("patientName", "doctorName", "clinicName", "date", "time"),
                "Hi {{1}}, your appointment with Dr. {{2}} at {{3}} is confirmed for {{4}} at {{5}}. See you soon!");
        seed(WhatsAppNotificationType.APPOINTMENT_REMINDER, "appointment_reminder_v1",
                List.of("patientName", "doctorName", "time"),
                "Hi {{1}}, reminder: you have an appointment with Dr. {{2}} tomorrow at {{3}}.");
        seed(WhatsAppNotificationType.CANCELLATION, "cancellation_v1",
                List.of("patientName", "doctorName", "date", "rebookLink"),
                "Hi {{1}}, your appointment with Dr. {{2}} on {{3}} has been cancelled. Please rebook here: {{4}}");
        seed(WhatsAppNotificationType.RESCHEDULE, "reschedule_v1",
                List.of("patientName", "doctorName", "date", "time"),
                "Hi {{1}}, your appointment with Dr. {{2}} has been rescheduled to {{3}} at {{4}}.");
        seed(WhatsAppNotificationType.LEAVE_CONFLICT, "leave_conflict_v1",
                List.of("patientName", "doctorName", "date", "rebookLink"),
                "Hi {{1}}, Dr. {{2}} is unavailable on {{3}} and your appointment was cancelled. Please rebook: {{4}}");
        seed(WhatsAppNotificationType.REVIEW_REQUEST, "review_request_v1",
                List.of("clinicName", "patientName", "reviewLink"),
                "Thank you for visiting {{1}}, {{2}}! We'd love your feedback — please leave us a review: {{3}}");
        seed(WhatsAppNotificationType.FOLLOWUP_T1, "followup_t1_v1",
                List.of("patientName", "doctorName"),
                "Hi {{1}}, reminder: your follow-up with Dr. {{2}} is scheduled for tomorrow.");
        seed(WhatsAppNotificationType.FOLLOWUP_TODAY, "followup_today_v1",
                List.of("patientName", "doctorName", "bookingLink"),
                "Hi {{1}}, today is your follow-up visit with Dr. {{2}}. Book your slot here: {{3}}");
    }

    private void seed(WhatsAppNotificationType type, String providerTemplateId,
                      List<String> schema, String sampleText) {
        if (templateRepository.findByType(type).isPresent()) {
            return;
        }
        templateRepository.save(WhatsAppTemplate.builder()
                .type(type)
                .providerTemplateId(providerTemplateId)
                .variableSchema(schema)
                .sampleText(sampleText)
                .active(true)
                .build());
        log.info("Seeded default WhatsApp template for type={}", type);
    }
}
