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
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Per-IP sliding-window rate limiter for public booking endpoints.
 *
 * Security improvements over the original:
 *  - X-Forwarded-For is only trusted from known private/loopback network ranges
 *    (trusted proxy detection) — prevents clients spoofing arbitrary IPs.
 *  - Stale map entries are purged on every request to prevent unbounded memory growth
 *    (original OOM risk with unique-IP load).
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class PublicBookingRateLimitFilter extends OncePerRequestFilter {

    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Value("${app.public-booking.rate-limit.enabled:true}")
    private boolean enabled;

    @Value("${app.public-booking.rate-limit.requests:60}")
    private int maxRequests;

    @Value("${app.public-booking.rate-limit.window-seconds:60}")
    private long windowSeconds;

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        return !enabled
                || "OPTIONS".equalsIgnoreCase(request.getMethod())
                || !request.getServletPath().startsWith("/public/");
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        // Evict expired entries periodically to prevent memory growth
        evictExpired();

        String key = resolveClientIp(request);
        long now = Instant.now().getEpochSecond();

        WindowCounter counter = counters.compute(key, (ignored, existing) -> {
            if (existing == null || now >= existing.windowResetAt()) {
                return new WindowCounter(now + windowSeconds, new AtomicInteger(1));
            }
            existing.count().incrementAndGet();
            return existing;
        });

        if (counter.count().get() > maxRequests) {
            long retryAfter = Math.max(1, counter.windowResetAt() - now);
            log.warn("SECURITY: Public booking rate limit hit: ip={}, count={}", key, counter.count().get());
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            objectMapper.writeValue(response.getWriter(),
                    ApiResponse.error("Too many public booking requests. Please try again later."));
            return;
        }

        filterChain.doFilter(request, response);
    }

    /** Remove all entries whose window has already expired. */
    private void evictExpired() {
        long now = Instant.now().getEpochSecond();
        Iterator<Map.Entry<String, WindowCounter>> it = counters.entrySet().iterator();
        while (it.hasNext()) {
            if (now >= it.next().getValue().windowResetAt()) {
                it.remove();
            }
        }
    }

    /**
     * Resolves client IP safely.
     * X-Forwarded-For is only trusted when the TCP connection originates from a
     * private/loopback network range (i.e. a trusted reverse proxy).
     * Direct internet clients use RemoteAddr directly — preventing XFF header spoofing.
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

    private record WindowCounter(long windowResetAt, AtomicInteger count) {}
}
