package com.s6121.parkinglot.model.dto.response;

public class LotResponse {

    private Long id;
    private String name;
    private Integer regularCapacity;
    private Integer handicappedCapacity;
    private Integer evCapacity;

    public Long getId () {
        return id;
    }

    public void setId ( Long id ) {
        this.id = id;
    }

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
