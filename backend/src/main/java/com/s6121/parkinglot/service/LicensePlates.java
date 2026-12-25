package com.s6121.parkinglot.service;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Macedonian licence plates: the city's 2 letters, 3-4 digits and 1-2 letters, like "SK 1234 AB".
 * The frontend has the same rule; the backend checks it again so the API can't be used to skip it.
 */
public final class LicensePlates {

    private static final Pattern MACEDONIAN = Pattern.compile("^([A-Z]{2})(\\d{3,4})([A-Z]{1,2})$");

    private LicensePlates() {
    }

    /**
     * The plate written as "SK 1234 AB", whatever spaces, dashes or small letters were typed,
     * or null when it isn't a Macedonian plate (such as "00234"). Writing every plate the same
     * way also means "SK1234AB" and "SK 1234 AB" are one car for the "already parked" check.
     */
    public static String toMacedonianFormat(String plate) {
        if (plate == null) {
            return null;
        }
        Matcher match = MACEDONIAN.matcher(plate.toUpperCase().replaceAll("[\\s-]", ""));
        return match.matches() ? match.group(1) + " " + match.group(2) + " " + match.group(3) : null;
    }
}
