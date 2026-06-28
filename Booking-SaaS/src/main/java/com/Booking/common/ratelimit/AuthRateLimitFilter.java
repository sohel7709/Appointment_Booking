package com.Booking.common.ratelimit;

import com.Booking.common.response.ApiResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import org.springframework.lang.NonNull;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Brute-force protection for authentication endpoints.
 *
 * Two-tier defence:
 *  1. Soft limit  — after maxAttempts in windowSeconds  → 429, keep counting
 *  2. Hard lockout — after lockoutAttempts in windowSeconds → 429 for lockoutSeconds
 *
 * IP resolution trusts the first IP in X-Forwarded-For ONLY when the direct
 * connection comes from a known private-network range (reverse-proxy scenario).
 * For all other direct connections the real RemoteAddr is used to prevent
 * X-Forwarded-For spoofing.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
@RequiredArgsConstructor
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> PROTECTED_PATHS = Set.of(
            "/auth/login", "/auth/refresh"
    );

    private final ObjectMapper objectMapper;

    @Value("${app.auth.rate-limit.enabled:true}")
    private boolean enabled;

    @Value("${app.auth.rate-limit.max-attempts:10}")
    private int maxAttempts;

    @Value("${app.auth.rate-limit.window-seconds:60}")
    private long windowSeconds;

    @Value("${app.auth.rate-limit.lockout-attempts:20}")
    private int lockoutAttempts;

    @Value("${app.auth.rate-limit.lockout-seconds:900}")
    private long lockoutSeconds;

    private final ConcurrentHashMap<String, AttemptWindow> attempts = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> lockedUntil = new ConcurrentHashMap<>();

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        if (!enabled || "OPTIONS".equalsIgnoreCase(request.getMethod())) return true;
        String path = request.getServletPath();
        return PROTECTED_PATHS.stream().noneMatch(path::equals);
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        String ip = resolveClientIp(request);
        long now = Instant.now().getEpochSecond();

        // Check if IP is in hard lockout
        Long lockExpiry = lockedUntil.get(ip);
        if (lockExpiry != null && now < lockExpiry) {
            log.warn("SECURITY: Locked IP attempted auth: ip={}, path={}, remainingSecs={}",
                    ip, request.getServletPath(), lockExpiry - now);
            rejectWithTooManyRequests(response, "Too many failed attempts. Try again in " +
                    ((lockExpiry - now) / 60 + 1) + " minutes.");
            return;
        }

        // Count this attempt
        AttemptWindow window = attempts.compute(ip, (k, existing) -> {
            if (existing == null || now >= existing.resetAt) {
                return new AttemptWindow(now + windowSeconds, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int count = window.count.get();

        // Trigger hard lockout
        if (count >= lockoutAttempts) {
            lockedUntil.put(ip, now + lockoutSeconds);
            attempts.remove(ip);
            log.warn("SECURITY: IP locked out after {} attempts: ip={}, lockoutSeconds={}",
                    count, ip, lockoutSeconds);
            rejectWithTooManyRequests(response,
                    "Account locked due to too many attempts. Try again later.");
            return;
        }

        // Soft rate limit
        if (count > maxAttempts) {
            log.warn("SECURITY: Auth rate limit exceeded: ip={}, attempts={}", ip, count);
            rejectWithTooManyRequests(response, "Too many login attempts. Please wait before trying again.");
            return;
        }

        chain.doFilter(request, response);

        // On successful response (2xx), clear the counter for this IP
        if (response.getStatus() >= 200 && response.getStatus() < 300) {
            attempts.remove(ip);
            lockedUntil.remove(ip);
        }
    }

    private void rejectWithTooManyRequests(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setHeader("Retry-After", String.valueOf(windowSeconds));
        objectMapper.writeValue(response.getWriter(), ApiResponse.error(message));
    }

    /**
     * Resolves client IP.
     * X-Forwarded-For is only trusted when the direct connection comes from
     * a private/loopback network range (meaning it passed through a trusted proxy).
     */
    private String resolveClientIp(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        if (isTrustedProxy(remoteAddr)) {
            String xff = request.getHeader("X-Forwarded-For");
            if (xff != null && !xff.isBlank()) {
                return xff.split(",")[0].trim();
            }
        }
        return remoteAddr;
    }

    private boolean isTrustedProxy(String ip) {
        return ip != null && (
                ip.startsWith("10.")
                || ip.startsWith("172.16.") || ip.startsWith("172.17.") || ip.startsWith("172.18.")
                || ip.startsWith("172.19.") || ip.startsWith("172.2") || ip.startsWith("172.30.")
                || ip.startsWith("172.31.")
                || ip.startsWith("192.168.")
                || ip.equals("127.0.0.1")
                || ip.equals("0:0:0:0:0:0:0:1")
                || ip.equals("::1")
        );
    }

    private record AttemptWindow(long resetAt, AtomicInteger count) {}
}
