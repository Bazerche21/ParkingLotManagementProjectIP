package com.s6121.parkinglot.repository;

import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Filters for listing parking sessions.
 *
 * Only the filters that were actually given become part of the WHERE clause. A JPQL query
 * like "(:startDate IS NULL OR ...)" sends a null parameter whose type PostgreSQL cannot
 * determine, which failed on Neon even though it worked on the H2 test database.
 */
public final class ParkingSessionSpecifications {

    private ParkingSessionSpecifications() {
    }

    public static Specification<ParkingSession> filtered(
            Long lotId,
            VehicleType vehicleType,
            SessionStatus status,
            String plate,
            OffsetDateTime startDate,
            OffsetDateTime endDate) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));
            if (lotId != null) {
                predicates.add(cb.equal(root.get("lot").get("id"), lotId));
            }
            if (vehicleType != null) {
                predicates.add(cb.equal(root.get("vehicleType"), vehicleType));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            String platePart = normalizePlate(plate);
            if (!platePart.isEmpty()) {
                // Part of a plate, any capitals: "sk 12" finds "SK 1234 AB".
                predicates.add(cb.like(cb.upper(root.<String>get("licencePlate")), "%" + escapeLike(platePart) + "%", '\\'));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<OffsetDateTime>get("checkInAt"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<OffsetDateTime>get("checkInAt"), endDate));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    /** The same clean-up the app does when it saves a plate: trimmed, single spaces, capitals. */
    public static String normalizePlate(String plate) {
        return plate == null ? "" : plate.trim().replaceAll("\\s+", " ").toUpperCase();
    }

    /** % and _ are wildcards in LIKE; escape them so they are searched for literally. */
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
