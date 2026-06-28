package com.Booking.module.whatsapp.repository;

import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.whatsapp.entity.WhatsAppTemplate;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WhatsAppTemplateRepository extends MongoRepository<WhatsAppTemplate, String> {
    Optional<WhatsAppTemplate> findByType(WhatsAppNotificationType type);
}
