package com.s6121.parkinglot.controller;

import com.s6121.parkinglot.model.entity.AuditLog;
import com.s6121.parkinglot.service.AuditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/audit-logs")
@Tag(name = "Audit Logs", description = "System audit trail")
public class AuditLogController {

    private final AuditService auditService;

    public AuditLogController ( AuditService auditService ) {
        this.auditService = auditService;
    }

    @GetMapping
    @Operation(summary = "Get all audit logs")
    public ResponseEntity<List<AuditLog>> getAuditLogs(){
        return ResponseEntity.ok(auditService.getAll());
    }
}
