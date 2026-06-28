package com.Booking.module.treatment.service;

import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.treatment.dto.TreatmentRequest;
import com.Booking.module.treatment.dto.TreatmentResponse;
import com.Booking.module.treatment.entity.Treatment;
import com.Booking.module.treatment.mapper.TreatmentMapper;
import com.Booking.module.treatment.repository.TreatmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TreatmentService {

    private final TreatmentRepository treatmentRepository;
    private final TreatmentMapper treatmentMapper;

    @Transactional
    public TreatmentResponse create(TreatmentRequest request) {
        Treatment treatment = treatmentMapper.toEntity(request);
        Treatment saved = treatmentRepository.save(treatment);
        log.info("Created treatment: id={}, name={}, clinicId={}", saved.getId(), saved.getName(), saved.getClinicId());
        return treatmentMapper.toResponse(saved);
    }

    public TreatmentResponse getById(String id) {
        Treatment treatment = findByIdOrThrow(id);
        return treatmentMapper.toResponse(treatment);
    }

    public Page<TreatmentResponse> getByClinic(String clinicId, Pageable pageable) {
        return treatmentRepository.findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(treatmentMapper::toResponse);
    }

    public Page<TreatmentResponse> getByClinicAndCategory(String clinicId, String category, Pageable pageable) {
        return treatmentRepository.findByClinicIdAndCategoryAndDeletedFalse(clinicId, category, pageable)
                .map(treatmentMapper::toResponse);
    }

    public Page<TreatmentResponse> searchByName(String clinicId, String name, Pageable pageable) {
        return treatmentRepository.findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(clinicId, name, pageable)
                .map(treatmentMapper::toResponse);
    }

    public Page<TreatmentResponse> getActive(String clinicId, Pageable pageable) {
        return treatmentRepository.findByClinicIdAndActiveAndDeletedFalse(clinicId, true, pageable)
                .map(treatmentMapper::toResponse);
    }

    @Transactional
    public TreatmentResponse update(String id, TreatmentRequest request) {
        Treatment treatment = findByIdOrThrow(id);
        treatmentMapper.updateEntity(treatment, request);
        Treatment updated = treatmentRepository.save(treatment);
        log.info("Updated treatment: id={}, name={}", updated.getId(), updated.getName());
        return treatmentMapper.toResponse(updated);
    }

    @Transactional
    public void softDelete(String id) {
        Treatment treatment = findByIdOrThrow(id);
        treatment.setDeleted(true);
        treatment.setDeletedAt(java.time.LocalDateTime.now());
        treatmentRepository.save(treatment);
        log.info("Soft-deleted treatment: id={}, name={}", treatment.getId(), treatment.getName());
    }

    private Treatment findByIdOrThrow(String id) {
        return treatmentRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Treatment", "id", id));
    }
}