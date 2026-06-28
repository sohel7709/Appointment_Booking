package com.Booking.module.admin.repository;

import com.Booking.module.admin.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface AuditLogRepository extends MongoRepository<AuditLog, String> {

    Page<AuditLog> findByClinicId(String clinicId, Pageable pageable);

    Page<AuditLog> findByActionType(String actionType, Pageable pageable);

    Page<AuditLog> findByEntityType(String entityType, Pageable pageable);

    Page<AuditLog> findByUserRole(String userRole, Pageable pageable);

    Page<AuditLog> findByCreatedAtBetween(LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    Page<AuditLog> findByClinicIdAndActionType(String clinicId, String actionType, Pageable pageable);

    Page<AuditLog> findByActionTypeAndCreatedAtBetween(String actionType, LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    Page<AuditLog> findByClinicIdAndCreatedAtBetween(String clinicId, LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    Page<AuditLog> findByEntityTypeAndCreatedAtBetween(String entityType, LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    Page<AuditLog> findByUserRoleAndCreatedAtBetween(String userRole, LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    Page<AuditLog> findByClinicIdAndActionTypeAndCreatedAtBetween(String clinicId, String actionType, LocalDateTime dateFrom, LocalDateTime dateTo, Pageable pageable);

    // ──────── Free-text search queries ────────

    @Query("{'$or': ["
         + "{'clinicName': {$regex: ?0, $options: 'i'}},"
         + "{'userName': {$regex: ?0, $options: 'i'}},"
         + "{'description': {$regex: ?0, $options: 'i'}},"
         + "{'entityId': {$regex: ?0, $options: 'i'}}"
         + "]}")
    Page<AuditLog> searchByKeyword(String keyword, Pageable pageable);

    @Query("{'clinicId': ?0, '$or': ["
         + "{'clinicName': {$regex: ?1, $options: 'i'}},"
         + "{'userName': {$regex: ?1, $options: 'i'}},"
         + "{'description': {$regex: ?1, $options: 'i'}},"
         + "{'entityId': {$regex: ?1, $options: 'i'}}"
         + "]}")
    Page<AuditLog> searchByKeywordAndClinicId(String clinicId, String keyword, Pageable pageable);
}
