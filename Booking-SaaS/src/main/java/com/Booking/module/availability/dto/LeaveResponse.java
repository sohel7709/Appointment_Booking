package com.Booking.module.availability.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Response DTO for a leave entry — matches the frontend contract.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Leave entry response")
public class LeaveResponse {

    @Schema(description = "Leave entry ID", example = "uuid")
    private String id;

    @Schema(description = "Doctor ID", example = "uuid")
    private String doctorId;

    @Schema(description = "Leave start date (inclusive)", example = "2026-07-10")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

    @Schema(description = "Leave end date (inclusive)", example = "2026-07-15")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate endDate;

    @Schema(description = "Reason for leave", example = "Vacation")
    private String reason;

    @Schema(description = "Leave status: pending | approved | rejected", example = "pending")
    private String status;

    @Schema(description = "Record creation timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'")
    private LocalDateTime createdAt;
}
