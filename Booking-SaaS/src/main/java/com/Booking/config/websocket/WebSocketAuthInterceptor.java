package com.Booking.config.websocket;

import com.Booking.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

/**
 * Validates a JWT token on every WebSocket handshake.
 *
 * Clients supply the token as a query parameter: ws://host/ws?token=<JWT>
 * If the token is missing or invalid the handshake is rejected before any
 * STOMP frames are exchanged — no data leaks over unauthenticated sockets.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements HandshakeInterceptor {

    private final JwtService jwtService;

    @Override
    public boolean beforeHandshake(@NonNull ServerHttpRequest request,
                                   @NonNull ServerHttpResponse response,
                                   @NonNull WebSocketHandler wsHandler,
                                   @NonNull Map<String, Object> attributes) {

        if (!(request instanceof ServletServerHttpRequest servletRequest)) {
            log.warn("SECURITY: WebSocket handshake rejected — not a servlet request");
            return false;
        }

        String token = servletRequest.getServletRequest().getParameter("token");
        if (token == null || token.isBlank()) {
            log.warn("SECURITY: WebSocket handshake rejected — no token from {}", request.getRemoteAddress());
            return false;
        }

        if (!jwtService.isTokenValid(token)) {
            log.warn("SECURITY: WebSocket handshake rejected — invalid/expired token from {}", request.getRemoteAddress());
            return false;
        }

        attributes.put("userId",   jwtService.extractUserId(token));
        attributes.put("clinicId", jwtService.extractClinicId(token));
        attributes.put("role",     jwtService.extractRole(token));
        return true;
    }

    @Override
    public void afterHandshake(@NonNull ServerHttpRequest request,
                               @NonNull ServerHttpResponse response,
                               @NonNull WebSocketHandler wsHandler,
                               @Nullable Exception exception) {
        // no-op
    }
}
