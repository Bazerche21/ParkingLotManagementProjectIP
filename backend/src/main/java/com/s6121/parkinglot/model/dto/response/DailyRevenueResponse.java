package com.s6121.parkinglot.model.dto.response;

import java.math.BigDecimal;

/** The money taken on one Skopje calendar day, and from how many finished sessions. */
public class DailyRevenueResponse {

    /** The day, as YYYY-MM-DD in Skopje time. */
    private String date;

    private BigDecimal revenue;

    /** How many sessions were checked out (and paid) that day. */
    private long sessions;

    public DailyRevenueResponse () {
    }

    public DailyRevenueResponse ( String date, BigDecimal revenue, long sessions ) {
        this.date = date;
        this.revenue = revenue;
        this.sessions = sessions;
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

    public long getSessions () {
        return sessions;
    }

    public void setSessions ( long sessions ) {
        this.sessions = sessions;
    }
}
