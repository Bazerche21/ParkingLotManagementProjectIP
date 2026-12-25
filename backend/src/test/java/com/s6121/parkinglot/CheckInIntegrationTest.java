package com.s6121.parkinglot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.s6121.parkinglot.model.entity.AppUser;
import com.s6121.parkinglot.model.entity.LotCapacity;
import com.s6121.parkinglot.model.entity.ParkingLot;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Checking cars in: the rules that keep the counts honest. */
@SpringBootTest(properties = {
        "app.jwt.secret=test-secret-that-is-at-least-thirty-two-characters",
        "app.seed.attendant.password=",
        "app.seed.manager.password="
})
@AutoConfigureMockMvc
class CheckInIntegrationTest {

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
        AppUser attendant = new AppUser();
        attendant.setUsername("check-in-test-attendant");
        attendant.setPasswordHash(passwordEncoder.encode("test-password"));
        attendant.setRole(UserRole.ATTENDANT);
        users.save(attendant);

        lotA = createLot("Lot A", 5);
        lotB = createLot("Lot B", 1);
        token = login();
    }

    @AfterEach
    void cleanUp() {
        sessions.deleteAll();
        capacities.deleteAll();
        lots.deleteAll();
    }

    @Test
    void refusesAPlateThatIsAlreadyParked() throws Exception {
        checkIn(lotA, "SK 1234 AB").andExpect(status().isCreated());

        checkIn(lotA, "SK 1234 AB")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PARKED"));
    }

    @Test
    void comparesPlatesWithoutCaringAboutCapitalsOrSpaces() throws Exception {
        checkIn(lotA, "SK 1234 AB").andExpect(status().isCreated());

        checkIn(lotA, "  sk   1234 ab ")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PARKED"));
    }

    @Test
    void refusesTheSamePlateInAnotherLotToo() throws Exception {
        checkIn(lotA, "SK 1234 AB").andExpect(status().isCreated());

        checkIn(lotB, "SK 1234 AB")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PARKED"));
    }

    @Test
    void allowsThePlateAgainOnceItHasBeenCheckedOut() throws Exception {
        String created = checkIn(lotA, "SK 1234 AB")
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long sessionId = objectMapper.readTree(created).get("id").asLong();

        mockMvc.perform(patch("/sessions/" + sessionId + "/check-out")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"checkOutAt\":\"2026-12-21T12:00:00Z\"}"))
                .andExpect(status().isOk());

        checkIn(lotA, "SK 1234 AB").andExpect(status().isCreated());
    }

    @Test
    void savesThePlateWrittenTheSameWayEveryTime() throws Exception {
        checkIn(lotA, "  sk   1234 ab ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.licensePlate").value("SK 1234 AB"));
    }

    @Test
    void refusesAPlateThatIsNotMacedonian() throws Exception {
        for (String plate : new String[] {"00234", "SK 12 AB", "1234 SK"}) {
            checkIn(lotA, plate)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Use a Macedonian licence plate, like SK 1234 AB."));
        }
    }

    @Test
    void savesDashesAndMissingSpacesAsOnePlate() throws Exception {
        checkIn(lotA, "sk-1234-ab")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.licensePlate").value("SK 1234 AB"));

        checkIn(lotA, "SK1234AB")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PARKED"));
    }

    @Test
    void saysTheLotIsFullWithItsOwnCode() throws Exception {
        checkIn(lotB, "SK 1111 AA").andExpect(status().isCreated());

        checkIn(lotB, "SK 2222 BB")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LOT_FULL"));
    }

    private ResultActions checkIn(ParkingLot lot, String plate) throws Exception {
        String body = objectMapper.createObjectNode()
                .put("licensePlate", plate)
                .put("vehicleType", "REGULAR")
                .put("checkInAt", "2026-12-21T10:00:00Z")
                .toString();
        return mockMvc.perform(post("/lots/" + lot.getId() + "/check-in")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ParkingLot createLot(String name, int regularSpaces) {
        ParkingLot lot = new ParkingLot();
        lot.setName(name);
        lot = lots.save(lot);
        LotCapacity capacity = new LotCapacity();
        capacity.setLot(lot);
        capacity.setVehicleType(VehicleType.REGULAR);
        capacity.setCapacity(regularSpaces);
        capacities.save(capacity);
        return lot;
    }

    private String login() throws Exception {
        String response = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.createObjectNode()
                                .put("username", "check-in-test-attendant")
                                .put("password", "test-password")
                                .toString()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }
}
