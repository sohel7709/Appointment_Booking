package com.Booking.module.prescription.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescribedMedicine {
    private String drugName;
    private String composition;
    private String dosage;
    private String frequency;
    private String duration;
    private String instructions;
}
