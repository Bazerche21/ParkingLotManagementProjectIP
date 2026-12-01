package com.s6121.parkinglot.model.dto.response;

import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class SessionResponse {

    private Long id;
    private Long lotId;
    private String lotName;
    private VehicleType vehicleType;
    private String licensePlate;
    private OffsetDateTime checkInAt;
    private OffsetDateTime checkOutAt;
    private BigDecimal totalFee;
    private SessionStatus status;

    public Long getId () {
        return id;
    }

    public void setId ( Long id ) {
        this.id = id;
    }

    public Long getLotId () {
        return lotId;
    }

    public void setLotId ( Long lotId ) {
        this.lotId = lotId;
    }

    public String getLotName () {
        return lotName;
    }

    public void setLotName ( String lotName ) {
        this.lotName = lotName;
    }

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

    public OffsetDateTime getCheckOutAt () {
        return checkOutAt;
    }

    public void setCheckOutAt ( OffsetDateTime checkOutAt ) {
        this.checkOutAt = checkOutAt;
    }

    public BigDecimal getTotalFee () {
        return totalFee;
    }

    public void setTotalFee ( BigDecimal totalFee ) {
        this.totalFee = totalFee;
    }

    public SessionStatus getStatus () {
        return status;
    }

    public void setStatus ( SessionStatus status ) {
        this.status = status;
    }
}
