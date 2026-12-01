package com.s6121.parkinglot.controller;

import com.s6121.parkinglot.model.dto.request.CreateRateRequest;
import com.s6121.parkinglot.model.entity.Rate;
import com.s6121.parkinglot.service.RateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/rates")
@Tag(name = "Rates", description = "Hourly rate management per vehicle type")
public class RateController {

    private final RateService rateService;

    public RateController ( RateService rateService ) {
        this.rateService = rateService;
    }

    @PostMapping
    @Operation(summary = "Create or update a rate for a vehicle type")
    public ResponseEntity<Rate> createRate( @Valid @RequestBody CreateRateRequest request ){
        return ResponseEntity.status(HttpStatus.CREATED).body(rateService.createOrUpdateRate(request));
    }

    @GetMapping
    @Operation(summary = "Get all defined rates")
    public ResponseEntity<List<Rate>> getRates(){
        return ResponseEntity.ok(rateService.getAllRates());
    }
}
