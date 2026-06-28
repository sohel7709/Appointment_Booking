package com.Booking.module.clinic.controller;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.response.ApiResponse;
import com.Booking.module.clinic.dto.ClinicRequest;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.clinic.dto.SubscriptionPlanResponse;
import com.Booking.module.clinic.service.ClinicService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@SuppressWarnings("deprecation")
public class ClinicControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private ClinicService clinicService;

    @Test
    @DisplayName("POST /clinics - should return 201 Created when request is valid")
    @WithMockUser(roles = "SUPER_ADMIN")
    void create_ShouldReturnCreated_WhenValid() throws Exception {
        ClinicRequest request = ClinicRequest.builder()
                .clinicName("Sunrise Dental")
                .slug("sunrise-dental")
                .email("info@sunrise.com")
                .phone("+911234567890")
                .address("123 Street")
                .subscriptionPlan("STARTER")
                .build();

        ClinicResponse response = ClinicResponse.builder()
                .id("1")
                .name("Sunrise Dental")
                .slug("sunrise-dental")
                .email("info@sunrise.com")
                .phone("+911234567890")
                .address("123 Street")
                .status(ClinicStatus.TRIAL)
                .subscriptionPlan(SubscriptionPlanResponse.builder().name("STARTER").build())
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();

        given(clinicService.create(any(ClinicRequest.class))).willReturn(response);

        mockMvc.perform(post("/clinics")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.name").value("Sunrise Dental"));
    }

    @Test
    @DisplayName("POST /clinics - should return 400 Bad Request when validation fails")
    @WithMockUser(roles = "SUPER_ADMIN")
    void create_ShouldReturnBadRequest_WhenInvalid() throws Exception {
        ClinicRequest request = ClinicRequest.builder()
                .clinicName("") // Invalid: Blank
                .slug("Invalid Slug") // Invalid: Pattern mismatch
                .email("invalid-email") // Invalid: Email format
                .phone("") // Invalid: Blank
                .address(null) // Invalid: Null
                .build();

        mockMvc.perform(post("/clinics")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors.clinicName").exists())
                .andExpect(jsonPath("$.errors.slug").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.phone").exists())
                .andExpect(jsonPath("$.errors.address").exists());
    }

    @Test
    @DisplayName("POST /clinics - should return 201 Created when address is a complex object")
    @WithMockUser(roles = "SUPER_ADMIN")
    void create_ShouldReturnCreated_WhenAddressIsObject() throws Exception {
        java.util.Map<String, String> addressObj = new java.util.HashMap<>();
        addressObj.put("street", "123 Main St");
        addressObj.put("city", "NY");
        addressObj.put("zip", "10001");

        ClinicRequest request = ClinicRequest.builder()
                .clinicName("Object Address Clinic")
                .slug("object-address-clinic")
                .email("object@clinic.com")
                .phone("+911234567899")
                .address(addressObj)
                .build();

        ClinicResponse response = ClinicResponse.builder()
                .id("2")
                .name("Object Address Clinic")
                .slug("object-address-clinic")
                .address("123 Main St, NY, 10001")
                .build();

        given(clinicService.create(any(ClinicRequest.class))).willReturn(response);

        mockMvc.perform(post("/clinics")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.address").value("123 Main St, NY, 10001"));
    }

    @Test
    @DisplayName("POST /clinics - should return 403 Forbidden when user is not SUPER_ADMIN")
    @WithMockUser(roles = "CLINIC_ADMIN")
    void create_ShouldReturnForbidden_WhenNotSuperAdmin() throws Exception {
        ClinicRequest request = ClinicRequest.builder()
                .clinicName("Sunrise Dental")
                .slug("sunrise-dental")
                .email("info@sunrise.com")
                .phone("+911234567890")
                .address("123 Street")
                .build();

        mockMvc.perform(post("/clinics")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }
}
