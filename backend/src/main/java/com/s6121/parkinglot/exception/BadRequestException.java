package com.s6121.parkinglot.exception;

/** A request that cannot be answered as asked, such as a date range that ends before it starts (400). */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
