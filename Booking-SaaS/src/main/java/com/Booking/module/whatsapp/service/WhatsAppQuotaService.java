package com.Booking.module.whatsapp.service;

import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.whatsapp.entity.WhatsAppQuotaUsage;
import com.Booking.module.whatsapp.repository.WhatsAppQuotaUsageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.YearMonth;

/**
 * Per-clinic monthly WhatsApp quota tracking and enforcement
 * (WhatsApp spec §4.4, §11).
 */
@Service
@RequiredArgsConstructor
public class WhatsAppQuotaService {

    private final WhatsAppQuotaUsageRepository quotaUsageRepository;
    private final ClinicRepository clinicRepository;

    private String currentMonth() {
        return YearMonth.now().toString(); // e.g. "2026-06"
    }

    /** True when the clinic still has quota left this month. */
    public boolean hasQuota(String clinicId) {
        int limit = clinicRepository.findById(clinicId)
                .map(Clinic::getWhatsappQuota)
                .orElse(0);
        if (limit <= 0) {
            return false;
        }
        int used = quotaUsageRepository.findByClinicIdAndMonth(clinicId, currentMonth())
                .map(WhatsAppQuotaUsage::getCountSent)
                .orElse(0);
        return used < limit;
    }

    /** Records one successful send against the current month's counter. */
    public synchronized void recordSend(String clinicId) {
        String month = currentMonth();
        WhatsAppQuotaUsage usage = quotaUsageRepository.findByClinicIdAndMonth(clinicId, month)
                .orElseGet(() -> WhatsAppQuotaUsage.builder()
                        .clinicId(clinicId)
                        .month(month)
                        .countSent(0)
                        .build());
        usage.setCountSent(usage.getCountSent() + 1);
        quotaUsageRepository.save(usage);
    }

    public int usedThisMonth(String clinicId) {
        return quotaUsageRepository.findByClinicIdAndMonth(clinicId, currentMonth())
                .map(WhatsAppQuotaUsage::getCountSent)
                .orElse(0);
    }
}
