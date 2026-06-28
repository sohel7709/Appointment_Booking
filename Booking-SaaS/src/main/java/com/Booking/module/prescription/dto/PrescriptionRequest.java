package com.Booking.module.prescription.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionRequest {

    @Size(max = 2000)
    private String diagnosis;

    @Size(max = 2000)
    private String treatment;

    @Valid
    private List<PrescribedMedicineDto> medicines;

    @Size(max = 1000)
    private String advice;

    @Min(1) @Max(365)
    private Integer followUpDays;
}
