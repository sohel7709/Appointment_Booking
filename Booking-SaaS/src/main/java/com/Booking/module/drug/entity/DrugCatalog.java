package com.Booking.module.drug.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.TextIndexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "drug_catalog")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DrugCatalog {

    @Id
    private String id;

    @TextIndexed(weight = 3)
    private String name;

    @TextIndexed(weight = 2)
    private String composition;

    private String manufacturer;
    private String packSize;
    private Double priceInr;
    private boolean discontinued;
    private String type;
}
