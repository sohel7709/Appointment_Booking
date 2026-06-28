package com.Booking.common.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Simple controller to redirect root (/) to the Swagger UI.
 * This helps avoid Tomcat's default 404 when hitting http://localhost:8080/
 */
@Controller
public class RootRedirectController {

    @GetMapping({"/", ""})
    public String redirectToSwagger() {
        // Redirect to the Swagger UI page served by springdoc
        return "redirect:/swagger-ui.html";
    }
}

