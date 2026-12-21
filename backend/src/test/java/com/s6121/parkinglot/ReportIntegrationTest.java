package com.s6121.parkinglot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.s6121.parkinglot.model.entity.AppUser;
import com.s6121.parkinglot.model.entity.ParkingLot;
import com.s6121.parkinglot.model.entity.ParkingSession;
import com.s6121.parkinglot.model.enums.SessionStatus;
import com.s6121.parkinglot.model.enums.UserRole;
import com.s6121.parkinglot.model.enums.VehicleType;
import com.s6121.parkinglot.repository.AppUserRepository;
import com.s6121.parkinglot.repository.LotCapacityRepository;
import com.s6121.parkinglot.repository.ParkingLotRepository;
import com.s6121.parkinglot.repository.ParkingSessionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The daily revenue report counts by calendar day in Skopje, not in UTC. */
@SpringBootTest(properties = {
        "app.jwt.secret=test-secret-that-is-at-least-thirty-two-characters",
        "app.seed.attendant.password=",
        "app.seed.manager.password="
})
@AutoConfigureMockMvc
class ReportIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private ParkingLotRepository lots;

    @Autowired
    private LotCapacityRepository capacities;

    @Autowired
    private ParkingSessionRepository sessions;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private ParkingLot lotA;
    private ParkingLot lotB;
    private String token;

    @BeforeEach
    void setUp() throws Exception {
        cleanUp();
        users.deleteAll();
        AppUser manager = new AppUser();
        manager.setUsername("report-test-manager");
        manager.setPasswordHash(passwordEncoder.encode("test-password"));
        manager.setRole(UserRole.MANAGER);
        users.save(manager);

        lotA = createLot("Lot A");
        lotB = createLot("Lot B");
        token = login();
    }

    @AfterEach
    void cleanUp() {
        sessions.deleteAll();
        capacities.deleteAll();
        lots.deleteAll();
    }

    @Test
    void listsEveryDayInTheRangeIncludingDaysWithoutRevenue() throws Exception {
        closed(lotA, "2026-12-15T10:00:00Z", "4.00");

        report("2026-12-14", "2026-12-16", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].date").value("2026-12-14"))
                .andExpect(jsonPath("$[0].revenue").value(0))
                .andExpect(jsonPath("$[0].sessions").value(0))
                .andExpect(jsonPath("$[1].revenue").value(4.00))
                .andExpect(jsonPath("$[1].sessions").value(1));
    }

    @Test
    void countsACheckOutJustAfterMidnightInSkopjeOnTheNewDay() throws Exception {
        // 23:30 UTC on 14 Dec is 00:30 on 15 Dec in Skopje (UTC+1 in winter).
        closed(lotA, "2026-12-14T23:30:00Z", "6.00");

        report("2026-12-14", "2026-12-15", null)
                .andExpect(jsonPath("$[0].revenue").value(0))
                .andExpect(jsonPath("$[1].date").value("2026-12-15"))
                .andExpect(jsonPath("$[1].revenue").value(6.00));
    }

    @Test
    void usesSummerTimeInSummer() throws Exception {
        // 22:30 UTC on 14 July is 00:30 on 15 July in Skopje (UTC+2 in summer), but would still be 14 July in winter time.
        closed(lotA, "2026-07-14T22:30:00Z", "2.00");

        report("2026-07-14", "2026-07-15", null)
                .andExpect(jsonPath("$[0].revenue").value(0))
                .andExpect(jsonPath("$[1].revenue").value(2.00));
    }

    @Test
    void leavesOutCheckOutsAfterTheLastDayEndsInSkopje() throws Exception {
        // 23:10 UTC on 15 Dec is already 16 Dec in Skopje, so it is not in a report up to 15 Dec.
        closed(lotA, "2026-12-15T23:10:00Z", "8.00");

        report("2026-12-15", "2026-12-15", null)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].revenue").value(0));
    }

    @Test
    void addsUpSeveralSessionsAndCanBeLimitedToOneLot() throws Exception {
        closed(lotA, "2026-12-15T09:00:00Z", "2.00");
        closed(lotA, "2026-12-15T12:00:00Z", "4.00");
        closed(lotB, "2026-12-15T13:00:00Z", "10.00");

        report("2026-12-15", "2026-12-15", null)
                .andExpect(jsonPath("$[0].revenue").value(16.00))
                .andExpect(jsonPath("$[0].sessions").value(3));

        report("2026-12-15", "2026-12-15", lotA.getId())
                .andExpect(jsonPath("$[0].revenue").value(6.00))
                .andExpect(jsonPath("$[0].sessions").value(2));
    }

    @Test
    void leavesOutDeletedSessionsAndCarsStillParked() throws Exception {
        ParkingSession deleted = closed(lotA, "2026-12-15T09:00:00Z", "5.00");
        deleted.setDeletedAt(LocalDateTime.now());
        sessions.save(deleted);
        ParkingSession parked = new ParkingSession();
        parked.setLot(lotA);
        parked.setVehicleType(VehicleType.REGULAR);
        parked.setLicencePlate("SK PARKED");
        parked.setCheckInAt(OffsetDateTime.parse("2026-12-15T08:00:00Z"));
        parked.setStatus(SessionStatus.ACTIVE);
        sessions.save(parked);

        report("2026-12-15", "2026-12-15", null)
                .andExpect(jsonPath("$[0].revenue").value(0))
                .andExpect(jsonPath("$[0].sessions").value(0));
    }

    @Test
    void refusesARangeThatEndsBeforeItStarts() throws Exception {
        report("2026-12-15", "2026-12-01", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void refusesARangeLongerThanAYear() throws Exception {
        report("2025-01-01", "2026-12-31", null)
                .andExpect(status().isBadRequest());
    }

    private ResultActions report(String from, String to, Long lotId) throws Exception {
        var request = get("/reports/daily-revenue")
                .param("from", from)
                .param("to", to)
                .header("Authorization", "Bearer " + token);
        if (lotId != null) {
            request = request.param("lotId", lotId.toString());
        }
        return mockMvc.perform(request);
    }

    /** A finished session that checked out at the given moment and paid the given fee. */
    private ParkingSession closed(ParkingLot lot, String checkOutAt, String fee) {
        OffsetDateTime out = OffsetDateTime.parse(checkOutAt);
        ParkingSession session = new ParkingSession();
        session.setLot(lot);
        session.setVehicleType(VehicleType.REGULAR);
        session.setLicencePlate("SK " + out.toEpochSecond());
        session.setCheckInAt(out.minusHours(1));
        session.setCheckOutAt(out);
        session.setTotalFee(new BigDecimal(fee));
        session.setStatus(SessionStatus.CLOSED);
        return sessions.save(session);
    }

    private ParkingLot createLot(String name) {
        ParkingLot lot = new ParkingLot();
        lot.setName(name);
        return lots.save(lot);
    }

    private String login() throws Exception {
        String response = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.createObjectNode()
                                .put("username", "report-test-manager")
                                .put("password", "test-password")
                                .toString()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }
}
