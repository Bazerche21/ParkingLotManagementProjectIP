package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.Rate;
import com.s6121.parkinglot.model.enums.VehicleType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RateRepository extends JpaRepository<Rate, Long > {

    Optional<Rate> findByVehicleType( VehicleType vehicleType);
}
