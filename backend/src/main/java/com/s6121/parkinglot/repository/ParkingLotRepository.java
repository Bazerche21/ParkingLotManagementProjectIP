package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {
    List<ParkingLot> findAllByDeletedAtIsNull();
    java.util.Optional<ParkingLot> findByIdAndDeletedAtIsNull(Long id);

    /** Is the name taken by another lot that is not deleted? Capitals do not matter. */
    boolean existsByNameIgnoreCaseAndDeletedAtIsNull(String name);

    /** The same, leaving out the lot being edited, so it can keep its own name. */
    boolean existsByNameIgnoreCaseAndDeletedAtIsNullAndIdNot(String name, Long id);
}
