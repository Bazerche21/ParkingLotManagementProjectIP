package com.s6121.parkinglot.model.dto.response;

import java.math.BigDecimal;

public class DailyRevenueResponse {

    private String date;

    private BigDecimal revenue;

    public DailyRevenueResponse () {
    }

    public DailyRevenueResponse ( String date, BigDecimal revenue ) {
        this.date = date;
        this.revenue = revenue;
    }

    public String getDate () {
        return date;
    }

    public void setDate ( String date ) {
        this.date = date;
    }

    public BigDecimal getRevenue () {
        return revenue;
    }

    public void setRevenue ( BigDecimal revenue ) {
        this.revenue = revenue;
    }
}
