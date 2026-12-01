package com.s6121.parkinglot.service;

import com.s6121.parkinglot.model.dto.response.DailyRevenueResponse;
import com.s6121.parkinglot.repository.ParkingSessionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final ParkingSessionRepository sessionRepository;

    public ReportService ( ParkingSessionRepository sessionRepository ) {
        this.sessionRepository = sessionRepository;
    }

    public List<DailyRevenueResponse> getDailyRevenue( OffsetDateTime start, OffsetDateTime end ){
        List<Object[]> results = sessionRepository.getDailyRevenue(start, end);

        return results.stream()
                .map(row -> new DailyRevenueResponse(
                        row[0].toString(),
                        row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO
                ))
                .collect(Collectors.toList());
    }
}
