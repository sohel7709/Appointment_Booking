package com.Booking.module.whatsapp.service;

import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.whatsapp.entity.ClinicNotificationSettings;
import com.Booking.module.whatsapp.repository.ClinicNotificationSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Per-clinic enable/disable of each notification type (WhatsApp spec Feature #12).
 * Default-on: a type is enabled unless an explicit row disables it.
 */
@Service
@RequiredArgsConstructor
public class WhatsAppSettingsService {

    private final ClinicNotificationSettingsRepository settingsRepository;

    public boolean isEnabled(String clinicId, WhatsAppNotificationType type) {
        return settingsRepository.findByClinicIdAndType(clinicId, type)
                .map(ClinicNotificationSettings::isEnabled)
                .orElse(true);
    }

    public List<ClinicNotificationSettings> getSettings(String clinicId) {
        return settingsRepository.findByClinicId(clinicId);
    }

    public ClinicNotificationSettings setEnabled(String clinicId, WhatsAppNotificationType type, boolean enabled) {
        ClinicNotificationSettings settings = settingsRepository.findByClinicIdAndType(clinicId, type)
                .orElseGet(() -> ClinicNotificationSettings.builder()
                        .clinicId(clinicId)
                        .type(type)
                        .build());
        settings.setEnabled(enabled);
        return settingsRepository.save(settings);
    }
}
