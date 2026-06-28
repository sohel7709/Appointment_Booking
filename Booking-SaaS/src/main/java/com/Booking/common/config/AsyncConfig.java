package com.Booking.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * Enables Spring's async + scheduling machinery.
 *
 * <p>The WhatsApp module uses a MongoDB-backed queue instead of an external
 * broker (the project has no Redis/BullMQ). {@code @Async} hands message sends
 * to this pool so appointment lifecycle calls never block on the provider API,
 * and {@code @Scheduled} drives the daily follow-up/reminder crons and the
 * retry sweep. See WhatsApp spec §3 (why a queue matters) and §4.4.
 */
@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {

    /** Executor used by the WhatsApp dispatch worker. */
    @Bean(name = "whatsappExecutor")
    public Executor whatsappExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(8);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("whatsapp-");
        executor.initialize();
        return executor;
    }
}
