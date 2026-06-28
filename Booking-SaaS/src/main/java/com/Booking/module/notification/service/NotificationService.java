package com.Booking.module.notification.service;

import com.Booking.module.notification.entity.Notification;
import com.Booking.module.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notificationRepository;

    public List<Notification> getClinicNotifications(String clinicId) {
        return notificationRepository.findByClinicIdOrderByCreatedAtDesc(clinicId);
    }

    public List<Notification> getUserNotifications(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public long getUnreadCount(String clinicId) {
        return notificationRepository.countByClinicIdAndReadFalse(clinicId);
    }

    public void markAsRead(String id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
    }

    public void markAllAsRead(String clinicId) {
        List<Notification> unread = notificationRepository.findByClinicIdAndReadFalse(clinicId);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }
}

