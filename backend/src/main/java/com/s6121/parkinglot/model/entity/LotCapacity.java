package com.s6121.parkinglot.model.entity;

import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.persistence.*;
import jakarta.validation.constraints.Min;

@Entity
@Table(name = "lot_capacity")
public class LotCapacity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lot_id")
    private ParkingLot lot;

    @Enumerated(EnumType.STRING)
    private VehicleType vehicleType;

    @Min(0)
    private Integer capacity;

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

    public Integer getCapacity () {
        return capacity;
    }

    public void setCapacity ( Integer capacity ) {
        this.capacity = capacity;
    }
}
