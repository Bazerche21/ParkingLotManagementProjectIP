package com.s6121.parkinglot.model.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;

/** A lot's name and spaces per vehicle type, for creating a lot and for editing one. */
public class CreateLotRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name has at most 100 characters")
    private String name;

    @NotNull(message = "Regular capacity is required")
    @Min(value = 0, message = "Regular capacity cannot be negative")
    private Integer regularCapacity;

    @NotNull(message = "Handicapped capacity is required")
    @Min(value = 0, message = "Handicapped capacity cannot be negative")
    private Integer handicappedCapacity;

    @NotNull(message = "EV capacity is required")
    @Min(value = 0, message = "EV capacity cannot be negative")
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
