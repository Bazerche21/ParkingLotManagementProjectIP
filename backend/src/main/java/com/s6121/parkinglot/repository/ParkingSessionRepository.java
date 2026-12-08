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

    @Query("""
    SELECT CAST(s.checkOutAt AS date), SUM(s.totalFee)
    FROM ParkingSession s
    WHERE s.checkOutAt BETWEEN :start AND :end
    AND s.deletedAt IS NULL
    GROUP BY CAST(s.checkOutAt AS date)
    ORDER BY CAST(s.checkOutAt AS date)
""")
    List<Object[]> getDailyRevenue(@Param("start") OffsetDateTime start, @Param("end") OffsetDateTime end);
}


