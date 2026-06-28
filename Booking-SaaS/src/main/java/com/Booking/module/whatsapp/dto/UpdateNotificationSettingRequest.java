package com.Booking.module.whatsapp.dto;

import com.Booking.common.enums.WhatsAppNotificationType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** Toggle one notification type on/off for a clinic (WhatsApp spec Feature #12). */
@Data
public class UpdateNotificationSettingRequest {

    @NotNull(message = "type is required")
    private WhatsAppNotificationType type;

    @NotNull(message = "enabled is required")
    private Boolean enabled;
}
