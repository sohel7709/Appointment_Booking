package com.Booking.module.admin.controller;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.module.admin.dto.AuditLogFilter;
import com.Booking.module.admin.dto.AuditLogResponse;
import com.Booking.module.admin.service.AuditLogService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@SuppressWarnings("deprecation")
class AuditLogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuditLogService auditLogService;

    @Test
    @DisplayName("GET /admin/audit-logs - should return paginated audit logs for SUPER_ADMIN")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getAuditLogs_ShouldReturnPaginatedLogs() throws Exception {
        AuditLogResponse logEntry = AuditLogResponse.builder()
                .id("log-1")
                .actionType("CLINIC_CREATED")
                .entityType("CLINIC")
                .clinicName("Smile Dental")
                .description("Clinic Smile Dental created")
                .createdAt(LocalDateTime.now())
                .build();

        PaginatedResponse<AuditLogResponse> response = PaginatedResponse.<AuditLogResponse>builder()
                .data(List.of(logEntry))
                .pagination(PaginatedResponse.PaginationDetails.builder()
                        .page(1)
                        .limit(20)
                        .total(1)
                        .totalPages(1)
                        .hasNextPage(false)
                        .hasPrevPage(false)
                        .build())
                .build();

        given(auditLogService.getAuditLogs(any(AuditLogFilter.class), any(Pageable.class))).willReturn(response);

        mockMvc.perform(get("/admin/audit-logs")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.data[0].id").value("log-1"))
                .andExpect(jsonPath("$.data.data[0].actionType").value("CLINIC_CREATED"))
                .andExpect(jsonPath("$.data.pagination.page").value(1))
                .andExpect(jsonPath("$.data.pagination.total").value(1));
    }

    @Test
    @DisplayName("GET /admin/audit-logs - should apply query parameter filters")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getAuditLogs_WithFilters_ShouldReturnFilteredLogs() throws Exception {
        given(auditLogService.getAuditLogs(any(AuditLogFilter.class), any(Pageable.class)))
                .willReturn(PaginatedResponse.<AuditLogResponse>builder().data(List.of()).build());

        mockMvc.perform(get("/admin/audit-logs")
                        .param("clinicId", "clinic-1")
                        .param("actionType", "CLINIC_CREATED")
                        .param("entityType", "CLINIC")
                        .param("dateFrom", "2026-01-01T00:00:00")
                        .param("dateTo", "2026-12-31T23:59:59")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("GET /admin/audit-logs - with search parameter")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getAuditLogs_WithSearch_ShouldReturnMatchingLogs() throws Exception {
        given(auditLogService.getAuditLogs(any(AuditLogFilter.class), any(Pageable.class)))
                .willReturn(PaginatedResponse.<AuditLogResponse>builder().data(List.of()).build());

        mockMvc.perform(get("/admin/audit-logs")
                        .param("search", "Smile Dental")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("GET /admin/audit-logs/{id} - should return audit log entry when found")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getAuditLogById_WhenFound_ShouldReturnLog() throws Exception {
        AuditLogResponse logEntry = AuditLogResponse.builder()
                .id("log-1")
                .actionType("CLINIC_CREATED")
                .description("Clinic created")
                .createdAt(LocalDateTime.now())
                .build();

        given(auditLogService.getAuditLogById("log-1")).willReturn(Optional.of(logEntry));

        mockMvc.perform(get("/admin/audit-logs/log-1")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value("log-1"));
    }

    @Test
    @DisplayName("GET /admin/audit-logs/{id} - should return 404 when not found")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getAuditLogById_WhenNotFound_ShouldReturn404() throws Exception {
        given(auditLogService.getAuditLogById("unknown")).willReturn(Optional.empty());

        mockMvc.perform(get("/admin/audit-logs/unknown")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("GET /admin/audit-logs - should reject non-SUPER_ADMIN users")
    @WithMockUser(roles = "CLINIC_ADMIN")
    void getAuditLogs_WithNonSuperAdmin_ShouldReturnForbidden() throws Exception {
        mockMvc.perform(get("/admin/audit-logs")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }
}
