package com.s6121.parkinglot.model.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class CreateLotRequest {

    @NotBlank(message = "Name is required")
    private String name;

    @NotNull(message = "Regular capacity is required")
    private Integer regularCapacity;

    @NotNull(message = "Handicapped capacity is requred")
    private Integer handicappedCapacity;

    @NotNull(message = "EV capacity is required")
    private Integer evCapacity;

    public String getName () {
        return name;
    }

    public void setName ( String name ) {
        this.name = name;
    }

    public Integer getRegularCapacity () {
        return regularCapacity;
    }

    public void setRegularCapacity ( Integer regularCapacity ) {
        this.regularCapacity = regularCapacity;
    }

    public Integer getHandicappedCapacity () {
        return handicappedCapacity;
    }

    public void setHandicappedCapacity ( Integer handicappedCapacity ) {
        this.handicappedCapacity = handicappedCapacity;
    }

    public Integer getEvCapacity () {
        return evCapacity;
    }

    public void setEvCapacity ( Integer evCapacity ) {
        this.evCapacity = evCapacity;
    }
}
