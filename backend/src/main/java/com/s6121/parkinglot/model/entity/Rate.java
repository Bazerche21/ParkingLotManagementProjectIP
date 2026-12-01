package com.s6121.parkinglot.model.entity;

import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;

@Entity
@Table(name = "rate")
public class Rate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private VehicleType vehicleType;

    @DecimalMin("0.01")
    private BigDecimal hourlyRate;

    public Long getId () {
        return id;
    }

    public void setId ( Long id ) {
        this.id = id;
    }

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
