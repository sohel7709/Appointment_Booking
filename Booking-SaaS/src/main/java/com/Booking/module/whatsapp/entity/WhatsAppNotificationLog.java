package com.Booking.module.whatsapp.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.common.enums.WhatsAppNotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

/**
 * A single WhatsApp message attempt and its delivery lifecycle.
 *
 * <p>Doubles as the queue: rows are created in {@code QUEUED} state by the
 * trigger engine and picked up by the dispatch worker. The provider webhook
 * later advances {@code status} via {@code providerMessageId}.
 * See WhatsApp spec §4.6.
 *
 * <p>Indexes:
 * <ul>
 *   <li>{@code (clinicId, status, type)} — log dashboard filtering</li>
 *   <li>{@code (status)} — retry sweep over FAILED/QUEUED rows</li>
 *   <li>{@code (providerMessageId)} — webhook status correlation</li>
 * </ul>
 */
@Document(collection = "whatsapp_notification_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndexes({
        @CompoundIndex(name = "idx_wa_clinic_status_type",
                def = "{'clinicId': 1, 'status': 1, 'type': 1}"),
        @CompoundIndex(name = "idx_wa_status",
                def = "{'status': 1}")
})
public class WhatsAppNotificationLog extends Auditable {

    @Id
    private String id;

    // ── Tenant / addressing ─────────────────────────────────────────────────
    @Indexed
    private String clinicId;
    private String patientId;
    private String appointmentId;       // nullable (e.g. follow-up reminders)
    private String recipientPhone;      // denormalized at enqueue time

    // ── What ────────────────────────────────────────────────────────────────
    private WhatsAppNotificationType type;
    private String providerTemplateId;  // Meta-approved template used
    private List<String> variables;     // ordered placeholders {{1}}, {{2}}, ...

    // ── Delivery ──────────────────────────────────────────────────────────────
    @Builder.Default
    private WhatsAppDeliveryStatus status = WhatsAppDeliveryStatus.QUEUED;

    @Indexed
    private String providerMessageId;   // set after a successful send
    private String failureReason;       // populated on FAILED / HELD / SKIPPED

    @Builder.Default
    private int attemptCount = 0;
    private LocalDateTime lastAttemptAt;
    private LocalDateTime nextRetryAt;  // exponential backoff schedule
    private LocalDateTime sentAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime readAt;
}
