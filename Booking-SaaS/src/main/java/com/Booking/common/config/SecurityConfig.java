package com.Booking.common.config;

import com.Booking.common.enums.Role;
import com.Booking.security.filter.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        //@formatter:off
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // ▸ Public
                        .requestMatchers("/", "/index.html", "/favicon.ico", "/static/**",
                                "/webjars/**", "/swagger-ui/**", "/v3/api-docs/**",
                                "/swagger-ui.html", "/api-docs/**").permitAll()
                        .requestMatchers("/public/**").permitAll()
                        // ▸ Provider webhooks (WhatsApp delivery status / inbound) — verified by provider signature, not JWT
                        .requestMatchers("/webhooks/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/auth/login", "/auth/refresh").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // ▸ Auth & Profile
                        .requestMatchers(HttpMethod.POST, "/auth/logout", "/auth/change-password").authenticated()
                        // register is method-guarded by @PreAuthorize(SUPER_ADMIN|CLINIC_ADMIN) in controller
                        .requestMatchers(HttpMethod.POST, "/auth/register")
                                .hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")
                        .requestMatchers("/profile/**").authenticated()


                        // ▸ SUPER_ADMIN
                        .requestMatchers("/super-admin/**", "/admin/**").hasRole("SUPER_ADMIN")

                        // ▸ Clinic-scoped appointments, patients, services (all staff roles)
                        .requestMatchers("/clinics/*/appointments/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/clinics/*/patients/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/clinics/*/services/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers(HttpMethod.GET, "/clinics/*/staff/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")

                        // ▸ Clinic management (admin-level write operations)
                        .requestMatchers("/clinics/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")
                        .requestMatchers("/settings/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")

                        // ▸ Users / Staff / Doctors (read: all staff, write: SUPER_ADMIN, CLINIC_ADMIN only)
                        .requestMatchers(HttpMethod.GET, "/users/**", "/staff/**", "/doctors/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/users/**", "/staff/**", "/doctors/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")

                        // ▸ Clinic-staff (all roles: SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, RECEPTIONIST)
                        .requestMatchers("/patients/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/appointments/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/treatments/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/dashboard/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        .requestMatchers("/notifications/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST", "PATIENT")
                        // ▸ WhatsApp notification logs / settings / quota (clinicId from JWT)
                        .requestMatchers("/whatsapp/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")


                        // ▸ Invoices (restricted to non-DOCTOR staff)
                        .requestMatchers("/invoices/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "RECEPTIONIST")

                        // ▸ Drug catalog search — accessible to all authenticated clinic staff
                        .requestMatchers(HttpMethod.GET, "/drugs/search").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")

                        // ▸ Prescriptions — doctors create, all staff read
                        .requestMatchers(HttpMethod.POST, "/appointments/*/prescription").hasAnyRole("DOCTOR")
                        .requestMatchers(HttpMethod.GET, "/appointments/*/prescription", "/prescriptions/**", "/patients/*/prescriptions").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")

                        // ▸ Services (read public, write CLINIC_ADMIN)
                        .requestMatchers(HttpMethod.GET, "/services/**").permitAll()
                        .requestMatchers("/services/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")

                        // ▸ Availability — all GET endpoints open to all staff roles
                        .requestMatchers(HttpMethod.GET, "/availability/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")
                        // ▸ Availability — write endpoints for admins and doctors
                        .requestMatchers(HttpMethod.POST, "/availability/holidays", "/availability/context/holidays").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.DELETE, "/availability/holidays/**", "/availability/context/holidays/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.POST, "/availability/leaves", "/availability/context/leaves").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.DELETE, "/availability/leaves/**", "/availability/context/leaves/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.PATCH, "/availability", "/availability/context").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.POST, "/availability", "/availability/context").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR")
                        .requestMatchers(HttpMethod.PUT, "/availability/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN")
                        .requestMatchers("/availability/**").hasAnyRole("SUPER_ADMIN", "CLINIC_ADMIN", "DOCTOR", "RECEPTIONIST")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
        //@formatter:on
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // Origins loaded from CORS_ALLOWED_ORIGINS env var — no hardcoded IPs
        List<String> origins = Arrays.asList(allowedOrigins.split(","));
        configuration.setAllowedOrigins(origins);
        configuration.setAllowCredentials(true);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }
}