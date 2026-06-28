package com.Booking.module.treatment.repository;

import com.Booking.module.treatment.entity.Treatment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TreatmentRepository extends MongoRepository<Treatment, String> {

    Page<Treatment> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    Page<Treatment> findByClinicIdAndCategoryAndDeletedFalse(String clinicId, String category, Pageable pageable);

    Page<Treatment> findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(String clinicId, String name, Pageable pageable);

    Page<Treatment> findByClinicIdAndActiveAndDeletedFalse(String clinicId, boolean active, Pageable pageable);
}