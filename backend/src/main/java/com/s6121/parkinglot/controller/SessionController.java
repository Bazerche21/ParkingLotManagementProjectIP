package com.s6121.parkinglot.controller;


import com.s6121.parkinglot.model.dto.request.CheckOutRequest;
import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;
import com.s6121.parkinglot.service.ParkingSessionService;
import com.s6121.parkinglot.model.dto.response.SessionResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;

@RestController
@RequestMapping("/sessions")
@Tag(name = "Parking Sessions", description = "Session check-in, check-out, and listing operations")
public class SessionController {

    private final ParkingSessionService sessionService;

    public SessionController(ParkingSessionService sessionService){
        this.sessionService = sessionService;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a parking session by ID")
    public ResponseEntity<SessionResponse> getSession(@PathVariable Long id){
        return ResponseEntity.ok(sessionService.getSession(id));
    }


    @PatchMapping("/{id}/check-out")
    @Operation(summary = "Check out a vehicle from the parking lot")
    public ResponseEntity<SessionResponse> checkOut(
            @PathVariable Long id,
            @Valid @RequestBody CheckOutRequest request) {
        return ResponseEntity.ok(sessionService.checkOut(id, request));
    }

    @GetMapping
    @Operation(summary = "List parking sessions with optional filters and pagination")
    public ResponseEntity<Page<SessionResponse>> getSessions(
            @RequestParam(required = false) Long lotId,
            @RequestParam(required = false)VehicleType vehicleType,
            @RequestParam(required = false) SessionStatus status,
            @RequestParam(required = false) String plate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)OffsetDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)OffsetDateTime endDate,
            Pageable pageable ){
        return ResponseEntity.ok(sessionService.getSessions(lotId, vehicleType, status, plate, startDate, endDate, pageable));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete a parking session")
    public ResponseEntity<Void> deleteSession(@PathVariable Long id){
        sessionService.softDelete(id);
        return ResponseEntity.noContent().build();
    }
}
