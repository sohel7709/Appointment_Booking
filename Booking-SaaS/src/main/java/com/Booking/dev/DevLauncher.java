package com.Booking.dev;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Profile;
import org.springframework.context.annotation.FilterType;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RestController;

/**
 * Minimal launcher used for local verification of the root redirect.
 * This starts a slim Spring Boot context that only scans the root redirect controller.
 * It intentionally does not exclude Mongo auto-configuration so repository and
 * MongoTemplate beans are available when this launcher runs. It also does not
 * exclude Spring Security auto-configuration (use a specific exclude only if
 * you have a strong reason to do so).
 */
@SpringBootApplication
@Profile("dev")
// Scan only controller types so OpenAPI (springdoc) can detect endpoints without creating repository/service beans.
@ComponentScan(
        useDefaultFilters = false,
        includeFilters = {
                @ComponentScan.Filter(type = FilterType.ANNOTATION, classes = Controller.class),
                @ComponentScan.Filter(type = FilterType.ANNOTATION, classes = RestController.class)
        },
        basePackages = "com.Booking"
)
public class DevLauncher {
    public static void main(String[] args) {
        SpringApplication.run(DevLauncher.class, args);
    }
}
