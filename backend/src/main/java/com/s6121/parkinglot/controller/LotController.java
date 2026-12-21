package com.s6121.parkinglot.controller;

import com.s6121.parkinglot.model.dto.request.CheckInRequest;
import com.s6121.parkinglot.model.dto.request.CreateLotRequest;
import com.s6121.parkinglot.model.dto.response.LotResponse;
import com.s6121.parkinglot.model.dto.response.SessionResponse;
import com.s6121.parkinglot.service.ParkingLotService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/lots")
@Tag(name = "Parking Lots", description = "Parking lot management operations")

public class LotController {

    private final ParkingLotService parkingLotService;

    public LotController(ParkingLotService parkingLotService) {
        this.parkingLotService = parkingLotService;
    }

    @GetMapping
    @Operation(summary = "List active parking lots")
    public ResponseEntity<List<LotResponse>> getLots() {
        return ResponseEntity.ok(parkingLotService.getLots());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a parking lot and its capacities")
    public ResponseEntity<LotResponse> getLot(@PathVariable Long id) {
        return ResponseEntity.ok(parkingLotService.getLot(id));
    }

    @PostMapping
    @Operation(summary = "Create a new parking lot")
    public ResponseEntity<LotResponse> createLot(@Valid @RequestBody CreateLotRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(parkingLotService.createLot(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Change a parking lot's name and capacities (managers only)")
    public ResponseEntity<LotResponse> updateLot(@PathVariable Long id, @Valid @RequestBody CreateLotRequest request){
        return ResponseEntity.ok(parkingLotService.updateLot(id, request));
    }

    @PostMapping("/{id}/check-in")
    @Operation(summary = "Check in a vehicle to the parking lot")
    public ResponseEntity<SessionResponse> checkIn(
            @PathVariable Long id,
            @Valid @RequestBody CheckInRequest request ){
        return ResponseEntity.status(HttpStatus.CREATED).body(parkingLotService.checkIn(id, request));
    }

    @GetMapping("/{id}/occupancy")
    @Operation(summary = "Get live occupancy per vehicle type for a parking lot")
    public ResponseEntity<Map<String, Long>> getOccupancy(@PathVariable Long id){
        return ResponseEntity.ok(parkingLotService.getOccupancy(id));
    }
}
