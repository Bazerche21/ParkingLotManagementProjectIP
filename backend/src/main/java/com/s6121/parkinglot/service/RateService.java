package com.s6121.parkinglot.service;

import com.s6121.parkinglot.model.dto.request.CreateRateRequest;
import com.s6121.parkinglot.model.entity.Rate;
import com.s6121.parkinglot.repository.RateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RateService {

    private final RateRepository rateRepository;
    private final AuditService auditService;


    public RateService ( RateRepository rateRepository, AuditService auditService ) {
        this.rateRepository = rateRepository;
        this.auditService = auditService;
    }

    @Transactional
    public Rate createOrUpdateRate( CreateRateRequest request ){
        Rate rate = rateRepository.findByVehicleType(request.getVehicleType())
                .orElse(new Rate());

        rate.setVehicleType(request.getVehicleType());
        rate.setHourlyRate(request.getHourlyRate());
        rate = rateRepository.save(rate);

        auditService.log("UPSERT_RATE", "Rate", rate.getId());
        return rate;
    }

    public List<Rate> getAllRates(){
        return  rateRepository.findAll();
    }
}
