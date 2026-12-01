package com.s6121.parkinglot.model.entity;

import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;

@Entity
@Table(
        name = "parking_session",
        indexes = {
                @Index(name = "idx_active_sessions", columnList = "vehicleType, checkOutAt" )
        }
)
public class ParkingSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lot_id")
    private ParkingLot lot;

    @Enumerated(EnumType.STRING)
    private VehicleType vehicleType;

    @NotBlank
    private String licencePlate;

    private OffsetDateTime checkInAt;
    private OffsetDateTime checkOutAt;
    private BigDecimal totalFee;

    @Enumerated(EnumType.STRING)
    private SessionStatus status;

    private LocalDateTime deletedAt;

    public Long getId () {
        return id;
    }

    public void setId ( Long id ) {
        this.id = id;
    }

    public ParkingLot getLot () {
        return lot;
    }

    public void setLot ( ParkingLot lot ) {
        this.lot = lot;
    }

    public VehicleType getVehicleType () {
        return vehicleType;
    }

    public void setVehicleType ( VehicleType vehicleType ) {
        this.vehicleType = vehicleType;
    }

    public String getLicencePlate () {
        return licencePlate;
    }

    public void setLicencePlate ( String licencePlate ) {
        this.licencePlate = licencePlate;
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

    public LocalDateTime getDeletedAt () {
        return deletedAt;
    }

    public void setDeletedAt ( LocalDateTime deletedAt ) {
        this.deletedAt = deletedAt;
    }
}
