package com.s6121.parkinglot.service;

import com.s6121.parkinglot.model.entity.AuditLog;
import com.s6121.parkinglot.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService( AuditLogRepository auditLogRepository){
        this.auditLogRepository = auditLogRepository;
    }

    public void log(String action, String entityName, Long entityId){
        AuditLog log = new AuditLog();
        log.setAction(action);
        log.setEntityName(entityName);
        log.setEntityId(entityId);
        log.setCreatedAt(LocalDateTime.now());
        auditLogRepository.save(log);

    }

    public List<AuditLog> getAll(){
        return auditLogRepository.findAll();
    }
}
