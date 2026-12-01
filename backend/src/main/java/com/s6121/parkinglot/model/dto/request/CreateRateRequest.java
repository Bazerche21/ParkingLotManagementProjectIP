package com.s6121.parkinglot.model.dto.request;

import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class CreateRateRequest {

    @NotNull(message = "Vehicle type is required")
    private VehicleType vehicleType;

    @NotNull(message = "Hourly rate is required")
    @DecimalMin(value = "0.01", message = "Hourly rate must be at least 0.01")
    private BigDecimal hourlyRate;

    public VehicleType getVehicleType () {
        return vehicleType;
    }

    public void setVehicleType ( VehicleType vehicleType ) {
        this.vehicleType = vehicleType;
    }

    public BigDecimal getHourlyRate () {
        return hourlyRate;
    }

    public void setHourlyRate ( BigDecimal hourlyRate ) {
        this.hourlyRate = hourlyRate;
    }
}
