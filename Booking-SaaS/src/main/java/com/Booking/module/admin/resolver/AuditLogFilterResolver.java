package com.Booking.module.admin.resolver;

import com.Booking.module.admin.dto.AuditLogFilter;
import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

/**
 * Custom argument resolver that builds an {@link AuditLogFilter} from query parameters.
 */
@Component
public class AuditLogFilterResolver implements HandlerMethodArgumentResolver {

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType().equals(AuditLogFilter.class);
    }

    @Override
    public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                  NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        return AuditLogFilter.builder()
                .clinicId(webRequest.getParameter("clinicId"))
                .actionType(webRequest.getParameter("actionType"))
                .entityType(webRequest.getParameter("entityType"))
                .userRole(webRequest.getParameter("userRole"))
                .search(webRequest.getParameter("search"))
                .dateFrom(parseDateTime(webRequest.getParameter("dateFrom")))
                .dateTo(parseDateTime(webRequest.getParameter("dateTo")))
                .build();
    }

    private LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDateTime.parse(value, DateTimeFormatter.ISO_DATE_TIME);
        } catch (DateTimeParseException e) {
            try {
                // Support date-only (start of day)
                return LocalDateTime.parse(value + "T00:00:00", DateTimeFormatter.ISO_DATE_TIME);
            } catch (DateTimeParseException ex) {
                return null;
            }
        }
    }
}
