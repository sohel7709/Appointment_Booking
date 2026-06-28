package com.Booking.security.filter;

import com.Booking.common.security.IntrusionDetectionService;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.security.ClinicContext;
import com.Booking.security.jwt.JwtService;
import com.Booking.security.service.CustomUserDetailsService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Intercepts every request, extracts the Bearer token from the Authorization header,
 * validates it, and sets the Spring Security context if valid.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final UserRepository userRepository;
    private final IntrusionDetectionService intrusionDetection;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {
        String token = extractToken(request);

        try {
            if (token != null && jwtService.isTokenValid(token)) {
                try {
                    String email = jwtService.extractEmail(token);
                    String userId = jwtService.extractUserId(token);
                    String clinicId = jwtService.extractClinicId(token);
                    Integer tokenVersion = jwtService.extractTokenVersion(token);

                    // Set clinic context for multi-tenancy
                    ClinicContext.setClinicId(clinicId);

                    // Validate token version for logout/password change
                    User user = userRepository.findById(userId)
                            .filter(u -> !u.isDeleted() && u.getTokenVersion() == tokenVersion)
                            .orElse(null);

                    if (user == null) {
                        log.warn("SECURITY: Invalid or outdated token version for user: {}", email);
                        intrusionDetection.recordInvalidJwt(request.getRemoteAddr());
                        SecurityContextHolder.clearContext();
                        filterChain.doFilter(request, response);
                        return;
                    }

                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                } catch (Exception e) {
                    log.warn("Failed to authenticate user from JWT: {}", e.getMessage());
                    SecurityContextHolder.clearContext();
                }
            }

            filterChain.doFilter(request, response);
        } finally {
            ClinicContext.clear();
        }
    }

    private String extractToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
