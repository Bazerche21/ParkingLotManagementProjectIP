package com.s6121.parkinglot.exception;

/**
 * A request that breaks a business rule (answered with 409 Conflict). The code tells the
 * frontend WHICH rule, so it can show the right message: several rules share the status 409.
 */
public class BusinessException extends RuntimeException{

    /** A full lot or type: no space left for this vehicle type. */
    public static final String LOT_FULL = "LOT_FULL";
    /** The plate is already parked (in any lot) and has not been checked out. */
    public static final String ALREADY_PARKED = "ALREADY_PARKED";
    /** Another lot already has this name. */
    public static final String DUPLICATE_NAME = "DUPLICATE_NAME";
    /** A capacity would be smaller than the cars of that type parked right now. */
    public static final String CAPACITY_BELOW_PARKED = "CAPACITY_BELOW_PARKED";
    /** Any other rule. */
    public static final String CONFLICT = "CONFLICT";

    private final String code;

    public BusinessException(String message){
        this(CONFLICT, message);
    }

    public BusinessException(String code, String message){
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
