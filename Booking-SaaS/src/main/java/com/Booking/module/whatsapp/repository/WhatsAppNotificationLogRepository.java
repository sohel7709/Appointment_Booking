package com.Booking.module.whatsapp.repository;

import com.Booking.common.enums.WhatsAppDeliveryStatus;
import com.Booking.common.enums.WhatsAppNotificationType;
import com.Booking.module.whatsapp.entity.WhatsAppNotificationLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WhatsAppNotificationLogRepository extends MongoRepository<WhatsAppNotificationLog, String> {

    Optional<WhatsAppNotificationLog> findByProviderMessageId(String providerMessageId);

    Page<WhatsAppNotificationLog> findByClinicIdOrderByCreatedAtDesc(String clinicId, Pageable pageable);

    Page<WhatsAppNotificationLog> findByClinicIdAndStatusOrderByCreatedAtDesc(
            String clinicId, WhatsAppDeliveryStatus status, Pageable pageable);

    Page<WhatsAppNotificationLog> findByClinicIdAndTypeOrderByCreatedAtDesc(
            String clinicId, WhatsAppNotificationType type, Pageable pageable);

    List<WhatsAppNotificationLog> findByAppointmentIdOrderByCreatedAtDesc(String appointmentId);

    /** Retry sweep: FAILED rows whose backoff window has elapsed. */
    List<WhatsAppNotificationLog> findByStatusAndNextRetryAtBefore(
            WhatsAppDeliveryStatus status, LocalDateTime cutoff);

    /** Status poll: recently-sent rows not yet in a terminal state, with a provider id. */
    List<WhatsAppNotificationLog> findByStatusInAndProviderMessageIdIsNotNullAndCreatedAtAfter(
            Collection<WhatsAppDeliveryStatus> statuses, LocalDateTime cutoff);

    long countByStatus(WhatsAppDeliveryStatus status);
}
