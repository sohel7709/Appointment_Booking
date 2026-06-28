package com.Booking.module.prescription.mapper;

import com.Booking.module.prescription.dto.PrescribedMedicineDto;
import com.Booking.module.prescription.dto.PrescriptionResponse;
import com.Booking.module.prescription.entity.PrescribedMedicine;
import com.Booking.module.prescription.entity.Prescription;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface PrescriptionMapper {

    PrescriptionResponse toResponse(Prescription prescription);

    PrescribedMedicine toEntity(PrescribedMedicineDto dto);

    PrescribedMedicineDto toDto(PrescribedMedicine medicine);

    List<PrescribedMedicine> toEntityList(List<PrescribedMedicineDto> dtos);

    List<PrescribedMedicineDto> toDtoList(List<PrescribedMedicine> medicines);
}
