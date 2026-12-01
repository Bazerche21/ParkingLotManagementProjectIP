package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.enums.VehicleType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface ParkingSessionRepository extends JpaRepository<ParkingSession, Long> {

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
        SELECT s FROM ParkingSession s
        WHERE s.deletedAt IS NULL 
        AND (:lotId IS NULL OR s.lot.id = :lotId)
        AND (:vehicleType IS NULL OR s.vehicleType = :vehicleType)
        AND (:startDate IS NULL OR s.checkInAt >= :startDate)
        AND (:endDate IS NULL OR s.checkInAt <= :endDate)
""")
    Page<ParkingSession> findAllFiltered(
            @Param("lotId") Long lotId,
            @Param("vehicleType") VehicleType vehicleType,
            @Param("startDate")OffsetDateTime startDate,
            @Param("endDate") OffsetDateTime endDate,
            Pageable pageable );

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


