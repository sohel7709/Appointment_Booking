package com.Booking.module.whatsapp.repository;

import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.whatsapp.entity.ClinicNotificationSettings;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClinicNotificationSettingsRepository extends MongoRepository<ClinicNotificationSettings, String> {
    Optional<ClinicNotificationSettings> findByClinicIdAndType(String clinicId, WhatsAppNotificationType type);
    List<ClinicNotificationSettings> findByClinicId(String clinicId);
}
