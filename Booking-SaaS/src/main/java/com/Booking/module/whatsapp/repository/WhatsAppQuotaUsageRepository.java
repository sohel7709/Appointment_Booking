package com.Booking.module.whatsapp.repository;

import com.Booking.module.whatsapp.entity.WhatsAppQuotaUsage;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WhatsAppQuotaUsageRepository extends MongoRepository<WhatsAppQuotaUsage, String> {
    Optional<WhatsAppQuotaUsage> findByClinicIdAndMonth(String clinicId, String month);
    List<WhatsAppQuotaUsage> findByMonth(String month);
}
