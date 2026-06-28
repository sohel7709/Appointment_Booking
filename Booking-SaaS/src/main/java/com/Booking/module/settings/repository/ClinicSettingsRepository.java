package com.Booking.module.settings.repository;

import com.Booking.module.settings.entity.ClinicSettings;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClinicSettingsRepository extends MongoRepository<ClinicSettings, String> {
    Optional<ClinicSettings> findByClinicId(String clinicId);
}
