package com.Booking;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@Slf4j
@SpringBootApplication
@EnableMongoAuditing
public class BookingSaaSApplication {

	public static void main(String[] args) {
		SpringApplication.run(BookingSaaSApplication.class, args);
		log.info("========================================================");
		log.info("  Dental Clinic SaaS Backend started successfully");
		log.info("  Swagger UI: http://localhost:8080/swagger-ui.html");
		log.info("========================================================");
	}

}

