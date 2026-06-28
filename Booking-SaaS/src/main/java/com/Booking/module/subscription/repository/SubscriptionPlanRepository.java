package com.Booking.module.subscription.repository;

import com.Booking.module.subscription.entity.SubscriptionPlan;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SubscriptionPlanRepository extends MongoRepository<SubscriptionPlan, String> {

    Page<SubscriptionPlan> findByDeletedFalse(Pageable pageable);

    Page<SubscriptionPlan> findByDeletedFalseAndActiveTrue(Pageable pageable);

    Page<SubscriptionPlan> findByNameContainingIgnoreCaseAndDeletedFalse(String name, Pageable pageable);

    Optional<SubscriptionPlan> findByIdAndDeletedFalse(String id);

    boolean existsByNameAndDeletedFalse(String name);

    boolean existsByNameAndIdNotAndDeletedFalse(String name, String id);
}
