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

import java.time.LocalDateTime;
import java.time.OffsetDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.jwt.secret=test-secret-that-is-at-least-thirty-two-characters",
        "app.seed.attendant.password=",
        "app.seed.manager.password="
})
@AutoConfigureMockMvc
class SessionFilterIntegrationTest {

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
    private String token;

    @BeforeEach
    void setUp() throws Exception {
        cleanUp();
        users.deleteAll();
        AppUser attendant = new AppUser();
        attendant.setUsername("filter-test-attendant");
        attendant.setPasswordHash(passwordEncoder.encode("test-password"));
        attendant.setRole(UserRole.ATTENDANT);
        users.save(attendant);

        lotA = createLot("Lot A");
        ParkingLot lotB = createLot("Lot B");
        createSession(lotA, VehicleType.REGULAR, "2026-12-01T08:00:00Z", false);
        createSession(lotA, VehicleType.EV, "2026-12-01T10:00:00Z", false);
        createSession(lotB, VehicleType.REGULAR, "2026-12-01T09:00:00Z", false);
        createSession(lotA, VehicleType.REGULAR, "2026-12-01T09:15:00Z", true);

        token = login();
    }

    @AfterEach
    void cleanUp() {
        sessions.deleteAll();
        capacities.deleteAll();
        lots.deleteAll();
    }

    @Test
    void listWithoutFiltersReturnsAllSessionsExceptDeleted() throws Exception {
        mockMvc.perform(get("/sessions").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    void listFiltersByLot() throws Exception {
        mockMvc.perform(get("/sessions")
                        .param("lotId", lotA.getId().toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void listFiltersByVehicleType() throws Exception {
        mockMvc.perform(get("/sessions")
                        .param("vehicleType", "EV")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].vehicleType").value("EV"));
    }

    @Test
    void listFiltersByCheckInDateRange() throws Exception {
        mockMvc.perform(get("/sessions")
                        .param("startDate", "2026-12-01T08:30:00Z")
                        .param("endDate", "2026-12-01T09:30:00Z")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].lotName").value("Lot B"));
    }

    @Test
    void listFiltersByStatus() throws Exception {
        ParkingSession closed = new ParkingSession();
        closed.setLot(lotA);
        closed.setVehicleType(VehicleType.REGULAR);
        closed.setLicencePlate("SK-CLOSED");
        closed.setCheckInAt(OffsetDateTime.parse("2026-12-01T07:00:00Z"));
        closed.setCheckOutAt(OffsetDateTime.parse("2026-12-01T07:30:00Z"));
        closed.setStatus(SessionStatus.CLOSED);
        sessions.save(closed);

        mockMvc.perform(get("/sessions")
                        .param("lotId", lotA.getId().toString())
                        .param("status", "ACTIVE")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));

        mockMvc.perform(get("/sessions")
                        .param("status", "CLOSED")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].licensePlate").value("SK-CLOSED"));
    }

    @Test
    void listFiltersByPartOfThePlateIgnoringCapitalsAndSpaces() throws Exception {
        // The sessions from setUp have plates like "SK-REGULAR-08:00" and "SK-EV-10:00".
        mockMvc.perform(get("/sessions")
                        .param("plate", "  sk-ev ")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].vehicleType").value("EV"));

        mockMvc.perform(get("/sessions")
                        .param("plate", "regular")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void listTreatsLikeWildcardsInThePlateAsNormalCharacters() throws Exception {
        mockMvc.perform(get("/sessions")
                        .param("plate", "%")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void listIgnoresAnEmptyPlateFilter() throws Exception {
        mockMvc.perform(get("/sessions")
                        .param("plate", "   ")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    private ParkingLot createLot(String name) {
        ParkingLot lot = new ParkingLot();
        lot.setName(name);
        return lots.save(lot);
    }

    private void createSession(ParkingLot lot, VehicleType type, String checkInAt, boolean deleted) {
        ParkingSession session = new ParkingSession();
        session.setLot(lot);
        session.setVehicleType(type);
        session.setLicencePlate("SK-" + type + "-" + checkInAt.substring(11, 16));
        session.setCheckInAt(OffsetDateTime.parse(checkInAt));
        session.setStatus(SessionStatus.ACTIVE);
        if (deleted) {
            session.setDeletedAt(LocalDateTime.now());
        }
        sessions.save(session);
    }

    private String login() throws Exception {
        String response = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.createObjectNode()
                                .put("username", "filter-test-attendant")
                                .put("password", "test-password")
                                .toString()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }
}
