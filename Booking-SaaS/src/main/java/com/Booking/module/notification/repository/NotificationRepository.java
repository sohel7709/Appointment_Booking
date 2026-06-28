package com.Booking.module.notification.repository;

import com.Booking.module.notification.entity.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByClinicIdOrderByCreatedAtDesc(String clinicId);
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);
    List<Notification> findByClinicIdAndReadFalse(String clinicId);
    long countByClinicIdAndReadFalse(String clinicId);
}

