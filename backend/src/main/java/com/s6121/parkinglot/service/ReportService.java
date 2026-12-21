package com.s6121.parkinglot.service;

import com.s6121.parkinglot.exception.BadRequestException;
import com.s6121.parkinglot.model.dto.response.DailyRevenueResponse;
import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.repository.ParkingSessionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class ReportService {

    /** The lot's own time zone: a "day" in the reports is a calendar day in Skopje. */
    public static final ZoneId LOT_ZONE = ZoneId.of("Europe/Skopje");

    /** The longest range one report covers. */
    public static final int MAX_DAYS = 366;

    private final ParkingSessionRepository sessionRepository;

    public ReportService ( ParkingSessionRepository sessionRepository ) {
        this.sessionRepository = sessionRepository;
    }

    /**
     * Revenue for every Skopje day from `from` to `to` (both included), also the days that
     * earned nothing, so a chart shows them as 0 instead of leaving them out. A session
     * counts on the day it was checked out, in Skopje time, daylight saving included.
     * With `lotId` only that lot counts; without it, every lot.
     */
    public List<DailyRevenueResponse> getDailyRevenue( LocalDate from, LocalDate to, Long lotId ){
        if (from.isAfter(to)) {
            throw new BadRequestException("The start day must be on or before the end day.");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new BadRequestException("A report covers at most " + MAX_DAYS + " days.");
        }

        // From midnight at the start of `from` to midnight after `to`, both in Skopje time.
        OffsetDateTime start = from.atStartOfDay(LOT_ZONE).toOffsetDateTime();
        OffsetDateTime end = to.plusDays(1).atStartOfDay(LOT_ZONE).toOffsetDateTime();

        Map<LocalDate, BigDecimal> revenue = new TreeMap<>();
        Map<LocalDate, Long> sessions = new TreeMap<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            revenue.put(day, BigDecimal.ZERO);
            sessions.put(day, 0L);
        }

        List<ParkingSession> closed =
                sessionRepository.findByCheckOutAtGreaterThanEqualAndCheckOutAtLessThanAndDeletedAtIsNull(start, end);
        for (ParkingSession session : closed) {
            if (lotId != null && !lotId.equals(session.getLot().getId())) {
                continue;
            }
            LocalDate day = session.getCheckOutAt().atZoneSameInstant(LOT_ZONE).toLocalDate();
            BigDecimal fee = session.getTotalFee() != null ? session.getTotalFee() : BigDecimal.ZERO;
            revenue.merge(day, fee, BigDecimal::add);
            sessions.merge(day, 1L, Long::sum);
        }

        List<DailyRevenueResponse> days = new ArrayList<>();
        for (LocalDate day : revenue.keySet()) {
            days.add(new DailyRevenueResponse(day.toString(), revenue.get(day), sessions.get(day)));
        }
        return days;
    }
}
