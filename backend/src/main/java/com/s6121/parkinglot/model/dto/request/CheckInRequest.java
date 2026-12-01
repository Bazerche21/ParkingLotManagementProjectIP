package com.s6121.parkinglot.model.dto.request;

import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

public class CheckInRequest {

    @NotNull(message = "Vehicle type is required")
    private VehicleType vehicleType;

    @NotBlank(message = "License plate is required")
    private String licensePlate;

    @NotNull(message = "Check-in time is required")
    private OffsetDateTime checkInAt;

    //OffsetDateTime means:
    //Date: 11 May 2026
    //Time: 14:30
    //Offset: +02:00 (2 hours ahead of UTC)

    public VehicleType getVehicleType () {
        return vehicleType;
    }

    public void setVehicleType ( VehicleType vehicleType ) {
        this.vehicleType = vehicleType;
    }

    public String getLicensePlate () {
        return licensePlate;
    }

    public void setLicensePlate ( String licensePlate ) {
        this.licensePlate = licensePlate;
    }

    public OffsetDateTime getCheckInAt () {
        return checkInAt;
    }

    public void setCheckInAt ( OffsetDateTime checkInAt ) {
        this.checkInAt = checkInAt;
    }
}
