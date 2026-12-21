package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.enums.VehicleType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface ParkingSessionRepository extends JpaRepository<ParkingSession, Long>,
        JpaSpecificationExecutor<ParkingSession> {

    @Query("""
        SELECT COUNT (s)
        FROM ParkingSession s
        WHERE s.lot.id = :lotId
        AND s.vehicleType = :vehicleType
        AND s.checkOutAt IS NULL
        AND s.deletedAt IS NULL
""")
    Long countActiveSessions( @Param ("lotId") Long lotId, @Param("vehicleType")VehicleType vehicleType);

    @Query("""
        SELECT COUNT (s)
        FROM ParkingSession s
        WHERE s.lot.id = :lotId
        AND s.vehicleType = :vehicleType
        AND s.checkOutAt IS NULL
        AND s.deletedAt IS NULL 
""")
    Long countActiveSessionsByType(@Param("lotId") Long lotId, @Param("vehicleType") VehicleType vehicleType);

    /**
     * How many cars with this plate are parked right now, in any lot. The plate must already be
     * normalized; UPPER also catches plates saved in small letters before the app normalized them.
     */
    @Query("""
        SELECT COUNT (s)
        FROM ParkingSession s
        WHERE UPPER(s.licencePlate) = :plate
        AND s.checkOutAt IS NULL
        AND s.deletedAt IS NULL
""")
    Long countActiveSessionsForPlate(@Param("plate") String plate);

    /**
     * The sessions checked out from `start` (included) to `end` (not included), not deleted.
     * The report groups them by Skopje day in Java: grouping with CAST(... AS date) in SQL
     * used the database's time zone (UTC on Neon), which put a check-out at 00:30 in Skopje
     * on the day before.
     */
    List<ParkingSession> findByCheckOutAtGreaterThanEqualAndCheckOutAtLessThanAndDeletedAtIsNull(
            OffsetDateTime start, OffsetDateTime end);
}


