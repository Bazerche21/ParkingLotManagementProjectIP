package com.s6121.parkinglot.config;

import com.s6121.parkinglot.model.entity.AppUser;
import com.s6121.parkinglot.model.enums.UserRole;
import com.s6121.parkinglot.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class InitialUserSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(InitialUserSeeder.class);

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String attendantUsername;
    private final String attendantPassword;
    private final String managerUsername;
    private final String managerPassword;

    public InitialUserSeeder(
            AppUserRepository users,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.attendant.username:attendant}") String attendantUsername,
            @Value("${app.seed.attendant.password:}") String attendantPassword,
            @Value("${app.seed.manager.username:manager}") String managerUsername,
            @Value("${app.seed.manager.password:}") String managerPassword) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.attendantUsername = attendantUsername;
        this.attendantPassword = attendantPassword;
        this.managerUsername = managerUsername;
        this.managerPassword = managerPassword;
    }

    @Override
    public void run(String... args) {
        seedUser(attendantUsername, attendantPassword, UserRole.ATTENDANT);
        seedUser(managerUsername, managerPassword, UserRole.MANAGER);
    }

    private void seedUser(String username, String password, UserRole role) {
        if (!StringUtils.hasText(password)) {
            logger.warn("Skipping the initial {} user because its password environment variable is empty", role);
            return;
        }
        if (!StringUtils.hasText(username)) {
            throw new IllegalStateException("A username must be configured for the initial " + role + " user");
        }
        if (users.findByUsername(username).isPresent()) {
            return;
        }

        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        users.save(user);
    }
}
