package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.LotCapacity;
import com.s6121.parkinglot.model.enums.VehicleType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LotCapacityRepository extends JpaRepository<LotCapacity, Long> {

    List<LotCapacity> findByLotId( Long lotId );

    @Query("SELECT lc.capacity FROM LotCapacity lc WHERE lc.lot.id = :lotId AND lc.vehicleType = :vehicleType")
    Integer findCapacity(@Param("lotId") Long lotId, @Param("vehicleType") VehicleType vehicleType);
}
