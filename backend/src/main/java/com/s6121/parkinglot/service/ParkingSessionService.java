package com.s6121.parkinglot.service;

import com.s6121.parkinglot.exception.BusinessException;
import com.s6121.parkinglot.exception.NotFoundException;
import com.s6121.parkinglot.model.dto.request.CheckOutRequest;
import com.s6121.parkinglot.model.dto.response.SessionResponse;
import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.entity.Rate;
import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;
import com.s6121.parkinglot.repository.ParkingSessionRepository;
import com.s6121.parkinglot.repository.ParkingSessionSpecifications;
import com.s6121.parkinglot.repository.RateRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;

@Service
public class ParkingSessionService {

    private final ParkingSessionRepository sessionRepository;
    private final RateRepository rateRepository;
    private final AuditService auditService;

    public ParkingSessionService ( ParkingSessionRepository sessionRepository, RateRepository rateRepository, AuditService auditService ) {
        this.sessionRepository = sessionRepository;
        this.rateRepository = rateRepository;
        this.auditService = auditService;
    }

    @Transactional
    public SessionResponse checkOut( Long sessionId, CheckOutRequest request ){
        ParkingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new NotFoundException("Session not found with id: " + sessionId));

        if(session.getDeletedAt() != null){
            throw new NotFoundException("Session not found with id: " + sessionId);
        }

        if(session.getStatus() == SessionStatus.CLOSED){
            throw new BusinessException("Session is already closed");
        }

        if (request.getCheckOutAt().isBefore(session.getCheckInAt())) {
            throw new BusinessException("Check-out time cannot be before check-in time");
        }

        session.setCheckOutAt(request.getCheckOutAt());

        BigDecimal fee = calculateFee(session.getVehicleType(), session.getCheckInAt(), request.getCheckOutAt());
        session.setTotalFee(fee);
        session.setStatus(SessionStatus.CLOSED);

        session = sessionRepository.save(session);
        auditService.log("CHECK_OUT", "ParkingSession", session.getId());

        return toResponse(session);
    }

    private BigDecimal calculateFee( VehicleType vehicleType, OffsetDateTime checkIn, OffsetDateTime checkOut ){
        long minutes = Duration.between(checkIn, checkOut).toMinutes();
        long hours = (minutes + 59)/ 60;
        if(hours == 0) hours = 1;

        Rate rate = rateRepository.findByVehicleType(vehicleType).orElse(null);
        if(rate == null){
            return BigDecimal.valueOf(hours).multiply(BigDecimal.valueOf(2.00));
        }

        return rate.getHourlyRate().multiply(BigDecimal.valueOf(hours));
    }

    public SessionResponse getSession(Long sessionId){
        ParkingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new NotFoundException("Session not found with id: " + sessionId));

        if(session.getDeletedAt() != null){
            throw new NotFoundException("Session not found with id: " + sessionId);

        }

        return toResponse(session);
    }

    public Page<SessionResponse> getSessions(Long lotId, VehicleType vehicleType, SessionStatus status, String plate,
                                             OffsetDateTime startDate, OffsetDateTime endDate,
                                                Pageable pageable ){
        return sessionRepository.findAll(
                        ParkingSessionSpecifications.filtered(lotId, vehicleType, status, plate, startDate, endDate),
                        pageable)
                .map(this::toResponse);
    }

    @Transactional
    public void softDelete(Long sessionId){
        ParkingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new NotFoundException("Session not found with id: " + sessionId));

        if(session.getDeletedAt() != null){
            throw new NotFoundException("Session not found with id: " + sessionId);

        }

        session.setDeletedAt(LocalDateTime.now());
        sessionRepository.save(session);
        auditService.log("DELETE", "ParkingSession", sessionId);
    }

    private SessionResponse toResponse(ParkingSession s) {
        SessionResponse r = new SessionResponse();
        r.setId(s.getId());
        r.setLotId(s.getLot().getId());
        r.setLotName(s.getLot().getName());
        r.setVehicleType(s.getVehicleType());
        r.setLicensePlate(s.getLicencePlate());
        r.setCheckInAt(s.getCheckInAt());
        r.setCheckOutAt(s.getCheckOutAt());
        r.setTotalFee(s.getTotalFee());
        r.setStatus(s.getStatus());
        return r;
    }
}
