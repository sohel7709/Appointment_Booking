package com.Booking.module.whatsapp.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

/** Quota usage widget payload (WhatsApp spec §5.3). */
@Data
@Builder
@AllArgsConstructor
public class QuotaUsageResponse {
    private String clinicId;
    private String month;
    private int used;
    private int limit;
}
