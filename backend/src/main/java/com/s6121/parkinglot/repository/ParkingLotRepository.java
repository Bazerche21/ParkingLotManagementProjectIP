package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {
    List<ParkingLot> findAllByDeletedAtIsNull();
    java.util.Optional<ParkingLot> findByIdAndDeletedAtIsNull(Long id);
}
