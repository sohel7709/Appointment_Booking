package com.Booking.module.drug.repository;

import com.Booking.module.drug.entity.DrugCatalog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;

public interface DrugCatalogRepository extends MongoRepository<DrugCatalog, String> {

    long countByDiscontinuedFalse();

    @Query("{ 'name': { $regex: ?0, $options: 'i' }, 'discontinued': false }")
    List<DrugCatalog> findByNameRegexAndNotDiscontinued(String regex);
}
