package com.s6121.parkinglot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.s6121.parkinglot.model.entity.AppUser;
import com.s6121.parkinglot.model.entity.LotCapacity;
import com.s6121.parkinglot.model.entity.ParkingLot;
import com.s6121.parkinglot.model.enums.UserRole;
import com.s6121.parkinglot.model.enums.VehicleType;
import com.s6121.parkinglot.repository.AppUserRepository;
import com.s6121.parkinglot.repository.LotCapacityRepository;
import com.s6121.parkinglot.repository.ParkingLotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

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
class LotApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private ParkingLotRepository lots;

    @Autowired
    private LotCapacityRepository capacities;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        capacities.deleteAll();
        lots.deleteAll();
        users.deleteAll();
        users.save(createAttendant());
    }

    @Test
    void attendantCanListLotsAndReadCapacityDetails() throws Exception {
        ParkingLot lot = createLot("Test lot");
        createCapacity(lot, VehicleType.REGULAR, 40);
        createCapacity(lot, VehicleType.HANDICAPPED, 3);
        createCapacity(lot, VehicleType.EV, 5);
        String token = loginAsAttendant();

        mockMvc.perform(get("/lots").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Test lot"));

        mockMvc.perform(get("/lots/" + lot.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regularCapacity").value(40))
                .andExpect(jsonPath("$.handicappedCapacity").value(3))
                .andExpect(jsonPath("$.evCapacity").value(5));
    }

    @Test
    void listExcludesSoftDeletedLots() throws Exception {
        createLot("Active lot");
        ParkingLot deletedLot = createLot("Deleted lot");
        deletedLot.setDeletedAt(java.time.LocalDateTime.now());
        lots.save(deletedLot);
        String token = loginAsAttendant();

        mockMvc.perform(get("/lots").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Active lot"));
    }

    @Test
    void lotDetailsReturnNotFoundForDeletedLots() throws Exception {
        ParkingLot lot = createLot("Deleted lot");
        lot.setDeletedAt(java.time.LocalDateTime.now());
        lots.save(lot);
        String token = loginAsAttendant();

        mockMvc.perform(get("/lots/" + lot.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").exists());
    }

    private String loginAsAttendant() throws Exception {
        String response = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.createObjectNode()
                                .put("username", "lot-test-attendant")
                                .put("password", "test-password")
                                .toString()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode json = objectMapper.readTree(response);
        return json.get("token").asText();
    }

    private AppUser createAttendant() {
        AppUser user = new AppUser();
        user.setUsername("lot-test-attendant");
        user.setPasswordHash(passwordEncoder.encode("test-password"));
        user.setRole(UserRole.ATTENDANT);
        return user;
    }

    private ParkingLot createLot(String name) {
        ParkingLot lot = new ParkingLot();
        lot.setName(name);
        return lots.save(lot);
    }

    private void createCapacity(ParkingLot lot, VehicleType type, int capacity) {
        LotCapacity lotCapacity = new LotCapacity();
        lotCapacity.setLot(lot);
        lotCapacity.setVehicleType(type);
        lotCapacity.setCapacity(capacity);
        capacities.save(lotCapacity);
    }
}
