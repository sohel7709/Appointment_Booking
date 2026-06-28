package com.Booking.common.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight in-process intrusion detection.
 *
 * Tracks and logs:
 *  - Repeated failed logins per IP / per email (credential stuffing, brute force)
 *  - Repeated access-denied events per IP (privilege escalation probes)
 *  - Repeated 404s per IP (endpoint enumeration / scanning)
 *  - Repeated invalid JWT events per IP (token forging attempts)
 *
 * Thresholds trigger SECURITY ALERT log entries at WARN level which can be
 * forwarded to a SIEM (e.g. CloudWatch, Datadog, Splunk) via log shipping.
 *
 * All counters are reset every hour by the scheduled eviction task.
 */
@Slf4j
@Service
public class IntrusionDetectionService {

    private static final int LOGIN_FAIL_THRESHOLD    = 10;
    private static final int ACCESS_DENIED_THRESHOLD = 15;
    private static final int NOT_FOUND_THRESHOLD     = 50;
    private static final int INVALID_JWT_THRESHOLD   = 10;

    private final ConcurrentHashMap<String, AtomicInteger> loginFailures    = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AtomicInteger> accessDenied     = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AtomicInteger> notFoundHits     = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AtomicInteger> invalidJwtHits   = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long>          firstSeenAt      = new ConcurrentHashMap<>();

    // ── Public recording methods ──────────────────────────────────────────────

    public void recordLoginFailure(String ip, String email) {
        int count = increment(loginFailures, ip);
        firstSeenAt.putIfAbsent(ip, Instant.now().getEpochSecond());

        if (count == LOGIN_FAIL_THRESHOLD) {
            log.warn("INTRUSION ALERT: {} failed login attempts from ip={} targeting email={}",
                    count, ip, maskEmail(email));
        } else if (count > LOGIN_FAIL_THRESHOLD && count % 10 == 0) {
            log.warn("INTRUSION ALERT: Ongoing brute force — {} failures from ip={}", count, ip);
        }
    }

    public void recordAccessDenied(String ip, String path) {
        int count = increment(accessDenied, ip);
        if (count == ACCESS_DENIED_THRESHOLD) {
            log.warn("INTRUSION ALERT: {} access-denied events from ip={} — possible privilege escalation probe (last path={})",
                    count, ip, path);
        }
    }

    public void recordNotFound(String ip, String path) {
        int count = increment(notFoundHits, ip);
        if (count == NOT_FOUND_THRESHOLD) {
            log.warn("INTRUSION ALERT: {} 404 responses to ip={} — possible endpoint enumeration (last path={})",
                    count, ip, path);
        }
    }

    public void recordInvalidJwt(String ip) {
        int count = increment(invalidJwtHits, ip);
        if (count == INVALID_JWT_THRESHOLD) {
            log.warn("INTRUSION ALERT: {} invalid JWT attempts from ip={} — possible token forging",
                    count, ip);
        }
    }

    // ── Hourly cleanup ────────────────────────────────────────────────────────

    @Scheduled(fixedDelay = 3_600_000)
    public void resetCounters() {
        int ips = loginFailures.size() + accessDenied.size() + notFoundHits.size() + invalidJwtHits.size();
        loginFailures.clear();
        accessDenied.clear();
        notFoundHits.clear();
        invalidJwtHits.clear();
        firstSeenAt.clear();
        if (ips > 0) {
            log.info("IntrusionDetection: hourly counters reset ({} tracked IPs cleared)", ips);
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private int increment(Map<String, AtomicInteger> map, String key) {
        return map.computeIfAbsent(key, k -> new AtomicInteger(0)).incrementAndGet();
    }

    /** Masks email for logs: so***@example.com */
    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "***";
        int at = email.indexOf('@');
        String local = email.substring(0, at);
        String domain = email.substring(at);
        if (local.length() <= 2) return "**" + domain;
        return local.charAt(0) + "*".repeat(local.length() - 2) + local.charAt(local.length() - 1) + domain;
    }
}
