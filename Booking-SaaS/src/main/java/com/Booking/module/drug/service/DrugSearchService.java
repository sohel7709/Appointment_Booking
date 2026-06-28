package com.Booking.module.drug.service;

import com.Booking.module.drug.entity.DrugCatalog;
import com.Booking.module.drug.repository.DrugCatalogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.TextCriteria;
import org.springframework.data.mongodb.core.query.TextQuery;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DrugSearchService {

    private final DrugCatalogRepository drugCatalogRepository;
    private final MongoTemplate mongoTemplate;

    public List<DrugCatalog> search(String q, int limit) {
        if (q == null || q.trim().length() < 2) return List.of();

        // Primary: MongoDB full-text search
        TextCriteria textCriteria = TextCriteria.forDefaultLanguage().matchingAny(q.trim());
        Query textQuery = TextQuery.queryText(textCriteria)
                .sortByScore()
                .addCriteria(Criteria.where("discontinued").is(false))
                .limit(limit);

        List<DrugCatalog> results = mongoTemplate.find(textQuery, DrugCatalog.class);

        // Fallback: prefix regex if text search returns fewer than 3 results
        if (results.size() < 3) {
            String regex = "^" + q.trim();
            List<DrugCatalog> fallback = drugCatalogRepository.findByNameRegexAndNotDiscontinued(regex);
            fallback.stream()
                    .filter(d -> results.stream().noneMatch(r -> r.getId().equals(d.getId())))
                    .limit(limit - results.size())
                    .forEach(results::add);
        }

        return results.subList(0, Math.min(results.size(), limit));
    }
}
