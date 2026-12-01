package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {
}
