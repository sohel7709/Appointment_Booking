package com.Booking.common.utils;

import org.springframework.util.StringUtils;
import java.util.Map;
import java.util.stream.Collectors;

public class AddressUtils {

    public static String formatAddress(Object address) {
        if (address == null) return "";
        if (address instanceof String) return (String) address;
        if (address instanceof Map) {
            Map<?, ?> map = (Map<?, ?>) address;
            return map.entrySet().stream()
                    .map(e -> e.getValue() != null ? e.getValue().toString() : "")
                    .filter(StringUtils::hasText)
                    .collect(Collectors.joining(", "));
        }
        return address.toString();
    }
}
