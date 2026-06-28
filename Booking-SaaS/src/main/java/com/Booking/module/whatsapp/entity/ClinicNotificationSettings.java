package com.Booking.module.whatsapp.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.WhatsAppNotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Per-clinic, per-type enable/disable toggle (WhatsApp spec Feature #12, §5.3).
 * Absence of a row means the type is enabled by default.
 */
@Document(collection = "clinic_notification_settings")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_type", def = "{'clinicId': 1, 'type': 1}", unique = true)
public class ClinicNotificationSettings extends Auditable {

    @Id
    private String id;

    private String clinicId;
    private WhatsAppNotificationType type;

    @Builder.Default
    private boolean enabled = true;
}
