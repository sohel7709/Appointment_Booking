package com.Booking.dev;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import com.mongodb.ConnectionString;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.SimpleMongoClientDatabaseFactory;

/**
 * Dev Mongo configuration stub.
 *
 * NOTE: The original implementation started an embedded Flapdoodle MongoDB instance.
 * The project declares that dependency as optional/runtime; to avoid classpath
 * issues during compilation on environments without that library, this stub
 * provides a MongoTemplate backed by the configured Spring MongoDB URI (defaults
 * to mongodb://localhost:27017/booking_saas). If you need an embedded Mongo for
 * local development, either install a local MongoDB server or add/adjust the
 * Flapdoodle dependency to match the expected API.
 */
@Configuration
@Profile("dev")
public class EmbeddedMongoConfig {
    // Intentionally left blank: dev profile no-op configuration.
    // Spring Boot's auto-configuration will create the necessary Mongo beans
    // (MongoDatabaseFactory, MongoTemplate, MongoMappingContext) from
    // the configured `spring.data.mongodb.uri`. This avoids conflicts when
    // connecting to a remote MongoDB (SRV URI) or letting the application use
    // the standard Spring Boot wiring.
}
