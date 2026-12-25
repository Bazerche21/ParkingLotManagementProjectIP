package com.s6121.parkinglot;

import com.s6121.parkinglot.service.LicensePlates;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/** The plate rule on its own, without Spring. */
class LicensePlatesTest {

    @Test
    void writesAMacedonianPlateTheSameWayEveryTime() {
        assertEquals("SK 1234 AB", LicensePlates.toMacedonianFormat("SK 1234 AB"));
        assertEquals("SK 1234 AB", LicensePlates.toMacedonianFormat("sk1234ab"));
        assertEquals("SK 1234 AB", LicensePlates.toMacedonianFormat(" sk-1234-ab "));
    }

    @Test
    void acceptsThreeDigitsAndOneLetterAtTheEnd() {
        assertEquals("TE 456 B", LicensePlates.toMacedonianFormat("te 456 b"));
    }

    @Test
    void refusesAnythingElse() {
        for (String plate : new String[] {"00234", "", "S 1234 AB", "SKO 1234 AB", "SK 12 AB", "SK 12345 AB", "SK 1234 ABC", "SK 1234", "SK@1234AB"}) {
            assertNull(LicensePlates.toMacedonianFormat(plate), plate);
        }
        assertNull(LicensePlates.toMacedonianFormat(null));
    }
}
