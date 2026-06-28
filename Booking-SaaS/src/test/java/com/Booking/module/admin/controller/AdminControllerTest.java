package com.Booking.module.admin.controller;

import com.Booking.common.dto.PaginatedResponse;
import com.Booking.common.enums.Role;
import com.Booking.module.admin.service.AdminUserService;
import com.Booking.module.user.dto.StaffResponse;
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

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@SuppressWarnings("deprecation")
public class AdminControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AdminUserService adminUserService;

    @Test
    @DisplayName("GET /admin/users - should return paginated users")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getUsers_ShouldReturnPaginatedUsers() throws Exception {
        StaffResponse user = StaffResponse.builder()
                .id("u1")
                .firstName("Jane")
                .lastName("Doe")
                .email("jane@example.com")
                .role(Role.CLINIC_ADMIN)
                .clinicId("c1")
                .build();

        PaginatedResponse<StaffResponse> response = PaginatedResponse.<StaffResponse>builder()
                .data(List.of(user))
                .pagination(PaginatedResponse.PaginationDetails.builder()
                        .page(1)
                        .limit(20)
                        .total(1)
                        .totalPages(1)
                        .hasNextPage(false)
                        .hasPrevPage(false)
                        .build())
                .build();

        given(adminUserService.getUsers(any(), any(), any(), any(Pageable.class))).willReturn(response);

        mockMvc.perform(get("/admin/users")
                        .param("page", "0")
                        .param("limit", "20")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.data[0].id").value("u1"))
                .andExpect(jsonPath("$.data.pagination.page").value(1))
                .andExpect(jsonPath("$.data.pagination.total").value(1));
    }

    @Test
    @DisplayName("GET /admin/users?clinicId=c1 - should return users for specific clinic")
    @WithMockUser(roles = "SUPER_ADMIN")
    void getUsers_WithClinicId_ShouldReturnFilteredUsers() throws Exception {
        given(adminUserService.getUsers(eq("c1"), any(), any(), any(Pageable.class)))
                .willReturn(PaginatedResponse.<StaffResponse>builder().data(List.of()).build());

        mockMvc.perform(get("/admin/users")
                        .param("clinicId", "c1")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
