package com.Booking.module.whatsapp.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.WhatsAppNotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

/**
 * Maps a notification type to its Meta-approved template (WhatsApp spec §4.2).
 *
 * <p>The trigger engine fills {@code variableSchema} placeholders rather than
 * hardcoding message text, so wording changes happen via template re-approval,
 * not code deploys.
 */
@Document(collection = "whatsapp_templates")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class WhatsAppTemplate extends Auditable {

    @Id
    private String id;

    /** One template per type (platform-level for MVP). */
    @Indexed(unique = true)
    private WhatsAppNotificationType type;

    /** Meta/provider template identifier or name (e.g. "booking_confirmation_v1"). */
    private String providerTemplateId;

    /** Ordered, human-readable names of the placeholders the template expects. */
    private List<String> variableSchema;

    /** Illustrative body text (for admin reference only; Meta owns the canonical copy). */
    private String sampleText;

    @Builder.Default
    private boolean active = true;
}
