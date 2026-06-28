package com.Booking.module.drug.seeder;

import com.Booking.module.drug.entity.DrugCatalog;
import com.Booking.module.drug.repository.DrugCatalogRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.TextIndexDefinition;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class DrugCatalogSeeder implements ApplicationRunner {

    private static final int BATCH_SIZE = 5000;

    private final DrugCatalogRepository drugCatalogRepository;
    private final MongoTemplate mongoTemplate;
    private final ObjectMapper objectMapper;

    @Override
    public void run(ApplicationArguments args) {
        if (drugCatalogRepository.count() > 0) {
            log.info("Drug catalog already seeded ({} medicines) — skipping.", drugCatalogRepository.count());
            return;
        }

        ClassPathResource resource = new ClassPathResource("data/medicines.json");
        if (!resource.exists()) {
            log.warn("medicines.json not found in classpath:data/ — drug catalog not seeded. " +
                    "Download from github.com/junioralive/Indian-Medicine-Dataset and place in src/main/resources/data/");
            return;
        }

        try (InputStream is = resource.getInputStream()) {
            log.info("Seeding drug catalog from medicines.json ...");
            long start = System.currentTimeMillis();

            List<Map<String, Object>> raw = objectMapper.readValue(is, new TypeReference<>() {});
            List<DrugCatalog> batch = new ArrayList<>(BATCH_SIZE);
            int total = 0;

            for (Map<String, Object> m : raw) {
                String comp1 = str(m, "short_composition1");
                String comp2 = str(m, "short_composition2");
                String composition = (comp1 != null ? comp1.trim() : "")
                        + (comp2 != null && !comp2.isBlank() ? " + " + comp2.trim() : "");

                DrugCatalog drug = DrugCatalog.builder()
                        .name(str(m, "name"))
                        .composition(composition.isBlank() ? null : composition)
                        .manufacturer(str(m, "manufacturer_name"))
                        .packSize(str(m, "pack_size_label"))
                        .priceInr(parseDouble(m.get("price(₹)")))
                        .discontinued("TRUE".equalsIgnoreCase(str(m, "Is_discontinued")))
                        .type(str(m, "type"))
                        .build();
                batch.add(drug);

                if (batch.size() == BATCH_SIZE) {
                    drugCatalogRepository.saveAll(batch);
                    total += batch.size();
                    batch.clear();
                    log.info("  Inserted {} medicines ...", total);
                }
            }
            if (!batch.isEmpty()) {
                drugCatalogRepository.saveAll(batch);
                total += batch.size();
            }

            ensureTextIndex();
            long elapsed = System.currentTimeMillis() - start;
            log.info("Drug catalog seeded: {} medicines in {}ms", total, elapsed);

        } catch (Exception e) {
            log.error("Drug catalog seeding failed: {}", e.getMessage(), e);
        }
    }

    private void ensureTextIndex() {
        try {
            TextIndexDefinition textIndex = new TextIndexDefinition.TextIndexDefinitionBuilder()
                    .onField("name", 3f)
                    .onField("composition", 2f)
                    .build();
            mongoTemplate.indexOps(DrugCatalog.class).ensureIndex(textIndex);
            log.info("Text index ensured on drug_catalog.name + composition");
        } catch (Exception e) {
            log.warn("Could not create text index on drug_catalog: {}", e.getMessage());
        }
    }

    private String str(Map<String, Object> m, String key) {
        Object val = m.get(key);
        return val != null ? val.toString() : null;
    }

    private Double parseDouble(Object val) {
        if (val == null) return null;
        try { return Double.parseDouble(val.toString()); }
        catch (NumberFormatException e) { return null; }
    }
}
