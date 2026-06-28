package com.Booking.module.settings.service;

import com.Booking.module.settings.entity.ClinicSettings;
import com.Booking.module.settings.repository.ClinicSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final ClinicSettingsRepository settingsRepository;

    public Map<String, Object> getSettings(String clinicId) {
        return settingsRepository.findByClinicId(clinicId)
                .map(ClinicSettings::getSettings)
                .orElse(new HashMap<>());
    }

    public Map<String, Object> updateSettings(String clinicId, Map<String, Object> settings) {
        ClinicSettings clinicSettings = settingsRepository.findByClinicId(clinicId)
                .orElse(ClinicSettings.builder().clinicId(clinicId).build());
        
        clinicSettings.setSettings(settings);
        ClinicSettings saved = settingsRepository.save(clinicSettings);
        return saved.getSettings();
    }
}
