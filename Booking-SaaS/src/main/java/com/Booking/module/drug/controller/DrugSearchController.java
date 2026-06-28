package com.Booking.module.drug.controller;

import com.Booking.module.drug.entity.DrugCatalog;
import com.Booking.module.drug.service.DrugSearchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/drugs")
@RequiredArgsConstructor
@Tag(name = "Drug Catalog", description = "Indian medicine catalog — autocomplete search")
public class DrugSearchController {

    private final DrugSearchService drugSearchService;

    @GetMapping("/search")
    @Operation(summary = "Search medicines by name or composition")
    public ResponseEntity<List<DrugCatalog>> search(
            @RequestParam String q,
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(drugSearchService.search(q, Math.min(limit, 20)));
    }
}
