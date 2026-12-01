package com.s6121.parkinglot.model.dto.request;

import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

public class CheckOutRequest {

    @NotNull(message = "Check-out time is required")
    private OffsetDateTime checkOutAt;

    public OffsetDateTime getCheckOutAt () {
        return checkOutAt;
    }

    public void setCheckOutAt ( OffsetDateTime checkOutAt ) {
        this.checkOutAt = checkOutAt;
    }
}
