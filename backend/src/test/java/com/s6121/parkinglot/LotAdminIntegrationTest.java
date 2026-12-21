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

import java.time.LocalDateTime;
import java.time.OffsetDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Creating and editing lots: unique names, sensible capacities, managers only. */
@SpringBootTest(properties = {
        "app.jwt.secret=test-secret-that-is-at-least-thirty-two-characters",
        "app.seed.attendant.password=",
        "app.seed.manager.password="
})
@AutoConfigureMockMvc
class LotAdminIntegrationTest {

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

    private String managerToken;
    private String attendantToken;

    @BeforeEach
    void setUp() throws Exception {
        cleanUp();
        users.deleteAll();
        users.save(user("lot-admin-manager", UserRole.MANAGER));
        users.save(user("lot-admin-attendant", UserRole.ATTENDANT));
        managerToken = login("lot-admin-manager");
        attendantToken = login("lot-admin-attendant");
    }

    @AfterEach
    void cleanUp() {
        sessions.deleteAll();
        capacities.deleteAll();
        lots.deleteAll();
    }

    @Test
    void refusesASecondLotWithTheSameName() throws Exception {
        create("Parking Novo Lisice 1", 90, 4, 2).andExpect(status().isCreated());

        create("  parking novo lisice 1 ", 10, 0, 0)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_NAME"));
    }

    @Test
    void letsTheNameOfADeletedLotBeUsedAgain() throws Exception {
        long id = idOf(create("Old lot", 5, 0, 0));
        ParkingLot old = lots.findById(id).orElseThrow();
        old.setDeletedAt(LocalDateTime.now());
        lots.save(old);

        create("Old lot", 5, 0, 0).andExpect(status().isCreated());
    }

    @Test
    void savesTheNameWithoutExtraSpaces() throws Exception {
        create("  Lot   A ", 5, 0, 0)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Lot A"));
    }

    @Test
    void refusesANegativeCapacity() throws Exception {
        create("Lot A", -1, 0, 0).andExpect(status().isBadRequest());
    }

    @Test
    void managerCanChangeTheNameAndTheSpaces() throws Exception {
        long id = idOf(create("Lot A", 10, 1, 1));

        update(id, "Lot A renamed", 20, 2, 0)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Lot A renamed"))
                .andExpect(jsonPath("$.regularCapacity").value(20));

        mockMvc.perform(get("/lots/" + id).header("Authorization", "Bearer " + managerToken))
                .andExpect(jsonPath("$.name").value("Lot A renamed"))
                .andExpect(jsonPath("$.regularCapacity").value(20))
                .andExpect(jsonPath("$.handicappedCapacity").value(2))
                .andExpect(jsonPath("$.evCapacity").value(0));
    }

    @Test
    void aLotCanKeepItsOwnNameWhenEdited() throws Exception {
        long id = idOf(create("Lot A", 10, 1, 1));

        update(id, "Lot A", 12, 1, 1).andExpect(status().isOk());
    }

    @Test
    void cannotBeRenamedToTheNameOfAnotherLot() throws Exception {
        create("Lot A", 10, 0, 0);
        long id = idOf(create("Lot B", 10, 0, 0));

        update(id, "lot a", 10, 0, 0)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_NAME"));
    }

    @Test
    void cannotGetFewerSpacesThanCarsParkedNow() throws Exception {
        long id = idOf(create("Lot A", 10, 0, 0));
        parkCars(id, 3);

        update(id, "Lot A", 2, 0, 0)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CAPACITY_BELOW_PARKED"));

        update(id, "Lot A", 3, 0, 0).andExpect(status().isOk());
    }

    @Test
    void editingAnUnknownLotIsNotFound() throws Exception {
        update(999999L, "Nowhere", 1, 0, 0).andExpect(status().isNotFound());
    }

    @Test
    void attendantsCannotEditLots() throws Exception {
        long id = idOf(create("Lot A", 10, 0, 0));

        mockMvc.perform(put("/lots/" + id)
                        .header("Authorization", "Bearer " + attendantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Hacked", 1, 0, 0)))
                .andExpect(status().isForbidden());
    }

    private ResultActions create(String name, int regular, int handicapped, int ev) throws Exception {
        return mockMvc.perform(post("/lots")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(name, regular, handicapped, ev)));
    }

    private ResultActions update(long id, String name, int regular, int handicapped, int ev) throws Exception {
        return mockMvc.perform(put("/lots/" + id)
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(name, regular, handicapped, ev)));
    }

    private String body(String name, int regular, int handicapped, int ev) {
        return objectMapper.createObjectNode()
                .put("name", name)
                .put("regularCapacity", regular)
                .put("handicappedCapacity", handicapped)
                .put("evCapacity", ev)
                .toString();
    }

    private long idOf(ResultActions created) throws Exception {
        return objectMapper.readTree(created.andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private void parkCars(long lotId, int count) {
        ParkingLot lot = lots.findById(lotId).orElseThrow();
        for (int i = 0; i < count; i++) {
            ParkingSession session = new ParkingSession();
            session.setLot(lot);
            session.setVehicleType(VehicleType.REGULAR);
            session.setLicencePlate("SK PARKED " + i);
            session.setCheckInAt(OffsetDateTime.parse("2026-12-21T10:00:00Z"));
            session.setStatus(SessionStatus.ACTIVE);
            sessions.save(session);
        }
    }

    private AppUser user(String username, UserRole role) {
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode("test-password"));
        user.setRole(role);
        return user;
    }

    private String login(String username) throws Exception {
        String response = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.createObjectNode()
                                .put("username", username)
                                .put("password", "test-password")
                                .toString()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }
}
