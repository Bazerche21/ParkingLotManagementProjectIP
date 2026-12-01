package com.s6121.parkinglot.controller;

import com.s6121.parkinglot.model.dto.response.DailyRevenueResponse;
import com.s6121.parkinglot.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;

@RestController
@RequestMapping("/reports")
@Tag(name = "Reports", description = "Revenue and occupancy reporting")
public class ReportController {

    private final ReportService reportService;

    public ReportController ( ReportService reportService ) {
        this.reportService = reportService;
    }

    @GetMapping("/daily-revenue")
    @Operation(summary = "Get daily revenue report for a date range")
    public ResponseEntity<List<DailyRevenueResponse>> getDailyRevenue(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime end){
        return ResponseEntity.ok(reportService.getDailyRevenue(start, end));
    }
}
