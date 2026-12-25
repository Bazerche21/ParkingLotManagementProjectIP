package com.s6121.parkinglot.service;

import com.s6121.parkinglot.exception.BadRequestException;
import com.s6121.parkinglot.exception.BusinessException;
import com.s6121.parkinglot.model.dto.request.CheckInRequest;
import com.s6121.parkinglot.model.dto.request.CreateLotRequest;
import com.s6121.parkinglot.model.dto.response.LotResponse;
import com.s6121.parkinglot.model.dto.response.SessionResponse;
import com.s6121.parkinglot.model.entity.LotCapacity;
import com.s6121.parkinglot.model.entity.ParkingLot;
import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.VehicleType;
import com.s6121.parkinglot.repository.LotCapacityRepository;
import com.s6121.parkinglot.repository.ParkingLotRepository;
import com.s6121.parkinglot.repository.ParkingSessionRepository;
import com.s6121.parkinglot.exception.NotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ParkingLotService {

    private final ParkingLotRepository parkingLotRepository;
    private final LotCapacityRepository lotCapacityRepository;
    private final ParkingSessionRepository parkingSessionRepository;
    private final AuditService auditService;

    public ParkingLotService ( ParkingLotRepository parkingLotRepository, LotCapacityRepository lotCapacityRepository, ParkingSessionRepository parkingSessionRepository, AuditService auditService ) {
        this.parkingLotRepository = parkingLotRepository;
        this.lotCapacityRepository = lotCapacityRepository;
        this.parkingSessionRepository = parkingSessionRepository;
        this.auditService = auditService;
    }

    @Transactional
    public LotResponse createLot( CreateLotRequest request ){
        String name = cleanName(request.getName());
        if (parkingLotRepository.existsByNameIgnoreCaseAndDeletedAtIsNull(name)) {
            throw duplicateName(name);
        }
        ParkingLot lot = new ParkingLot();
        lot.setName(name);
        lot = parkingLotRepository.save(lot);

        saveCapacity(lot, VehicleType.REGULAR, request.getRegularCapacity());
        saveCapacity(lot, VehicleType.HANDICAPPED, request.getHandicappedCapacity());
        saveCapacity(lot, VehicleType.EV, request.getEvCapacity());

        auditService.log("CREATE", "ParkingLot", lot.getId());

        return toResponse(lot, request.getRegularCapacity(), request.getHandicappedCapacity(), request.getEvCapacity());

    }

    /**
     * Changes a lot's name and spaces. The name must stay unique, and no vehicle type can get
     * fewer spaces than cars of that type parked right now: those cars would have nowhere to be.
     */
    @Transactional
    public LotResponse updateLot(Long lotId, CreateLotRequest request) {
        ParkingLot lot = parkingLotRepository.findByIdAndDeletedAtIsNull(lotId)
                .orElseThrow(() -> new NotFoundException("Parking lot not found with id: " + lotId));

        String name = cleanName(request.getName());
        if (parkingLotRepository.existsByNameIgnoreCaseAndDeletedAtIsNullAndIdNot(name, lotId)) {
            throw duplicateName(name);
        }

        Map<VehicleType, Integer> wanted = Map.of(
                VehicleType.REGULAR, request.getRegularCapacity(),
                VehicleType.HANDICAPPED, request.getHandicappedCapacity(),
                VehicleType.EV, request.getEvCapacity());
        for (VehicleType type : VehicleType.values()) {
            long parked = parkingSessionRepository.countActiveSessions(lotId, type);
            if (wanted.get(type) < parked) {
                throw new BusinessException(BusinessException.CAPACITY_BELOW_PARKED,
                        parked + " " + type + " cars are parked now, so this lot needs at least " + parked
                                + " " + type + " spaces.");
            }
        }

        lot.setName(name);
        parkingLotRepository.save(lot);
        Map<VehicleType, LotCapacity> existing = new HashMap<>();
        for (LotCapacity capacity : lotCapacityRepository.findByLotId(lotId)) {
            existing.put(capacity.getVehicleType(), capacity);
        }
        for (VehicleType type : VehicleType.values()) {
            LotCapacity capacity = existing.get(type);
            if (capacity == null) {
                saveCapacity(lot, type, wanted.get(type));
            } else {
                capacity.setCapacity(wanted.get(type));
                lotCapacityRepository.save(capacity);
            }
        }

        auditService.log("UPDATE", "ParkingLot", lot.getId());
        return toResponse(lot, request.getRegularCapacity(), request.getHandicappedCapacity(), request.getEvCapacity());
    }

    /** A name without spaces at the ends, so "Lot A " and "Lot A" are the same name. */
    private static String cleanName(String name) {
        return name.trim().replaceAll("\\s+", " ");
    }

    private static BusinessException duplicateName(String name) {
        return new BusinessException(BusinessException.DUPLICATE_NAME, "A lot called \"" + name + "\" already exists.");
    }

    @Transactional(readOnly = true)
    public List<LotResponse> getLots() {
        return parkingLotRepository.findAllByDeletedAtIsNull().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public LotResponse getLot(Long lotId) {
        ParkingLot lot = parkingLotRepository.findByIdAndDeletedAtIsNull(lotId)
                .orElseThrow(() -> new NotFoundException("Parking lot not found with id: " + lotId));
        return toResponse(lot);
    }

    private void saveCapacity(ParkingLot lot, VehicleType type, Integer capacity){
        LotCapacity lc = new LotCapacity();
        lc.setLot(lot);
        lc.setVehicleType(type);
        lc.setCapacity(capacity);
        lotCapacityRepository.save(lc);
    }

    @Transactional
    public SessionResponse checkIn(Long lotId, CheckInRequest request){
        ParkingLot lot = parkingLotRepository.findById(lotId)
                .orElseThrow(() -> new NotFoundException("Parking lot not found with id: " + lotId));

        // Only Macedonian plates, saved as "SK 1234 AB" however they were typed.
        String plate = LicensePlates.toMacedonianFormat(request.getLicensePlate());
        if (plate == null) {
            throw new BadRequestException("Use a Macedonian licence plate, like SK 1234 AB.");
        }

        // One car cannot be parked twice: refuse a plate that is still checked in, in this lot or any other.
        if (parkingSessionRepository.countActiveSessionsForPlate(plate) > 0) {
            throw new BusinessException(BusinessException.ALREADY_PARKED,
                    "Vehicle " + plate + " is already parked. Check it out first.");
        }

        Integer capacity = lotCapacityRepository.findCapacity(lotId, request.getVehicleType());
        if(capacity == null){
            throw new BusinessException(("No capacity configured for vehicle type: " + request.getVehicleType()));
        }

        Long occupied = parkingSessionRepository.countActiveSessions(lotId, request.getVehicleType());

        if(occupied >= capacity){
            throw new BusinessException(BusinessException.LOT_FULL, ("Parking type full: " + request.getVehicleType() + "(capacity " + capacity + ", occupied: " + occupied + ")"));
        }

        ParkingSession session = new ParkingSession();
        session.setLot(lot);
        session.setVehicleType(request.getVehicleType());
        session.setLicencePlate(plate);
        session.setCheckInAt(request.getCheckInAt());
        session.setStatus(SessionStatus.ACTIVE);

        session = parkingSessionRepository.save(session);
        auditService.log("CHECK_IN", "ParkingSession", session.getId());

        return toSessionResponse(session);
    }

    public Map<String, Long> getOccupancy(Long lotId){
        if(!parkingLotRepository.existsById(lotId)){
            throw new NotFoundException("Parking lot not found with id: " + lotId);
        }
        Map<String, Long> occupancy = new HashMap<>();
        for(VehicleType type: VehicleType.values()){
            Long count = parkingSessionRepository.countActiveSessions(lotId, type);
            occupancy.put(type.name(), count);
        }
        return occupancy;
    }

    private LotResponse toResponse(ParkingLot lot) {
        Integer regular = null;
        Integer handicapped = null;
        Integer ev = null;
        for (LotCapacity capacity : lotCapacityRepository.findByLotId(lot.getId())) {
            switch (capacity.getVehicleType()) {
                case REGULAR -> regular = capacity.getCapacity();
                case HANDICAPPED -> handicapped = capacity.getCapacity();
                case EV -> ev = capacity.getCapacity();
            }
        }
        return toResponse(lot, regular, handicapped, ev);
    }

    private LotResponse toResponse(ParkingLot lot, Integer regular, Integer handicapped, Integer ev){
        LotResponse r = new LotResponse();
        r.setId(lot.getId());
        r.setName(lot.getName());
        r.setRegularCapacity(regular);
        r.setHandicappedCapacity(handicapped);
        r.setEvCapacity(ev);
        return r;
    }

    private SessionResponse toSessionResponse(ParkingSession s){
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
