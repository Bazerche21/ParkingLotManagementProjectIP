package com.s6121.parkinglot.service;

import com.s6121.parkinglot.model.dto.request.LoginRequest;
import com.s6121.parkinglot.model.dto.response.LoginResponse;
import com.s6121.parkinglot.model.enums.UserRole;
import com.s6121.parkinglot.repository.AppUserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final AppUserRepository users;
    private final JwtTokenService jwtTokenService;

    public AuthService(
            AuthenticationManager authenticationManager,
            AppUserRepository users,
            JwtTokenService jwtTokenService) {
        this.authenticationManager = authenticationManager;
        this.users = users;
        this.jwtTokenService = jwtTokenService;
    }

    public LoginResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));
        UserRole role = users.findByUsername(request.username())
                .orElseThrow(() -> new IllegalStateException("Authenticated user was not found"))
                .getRole();
        return jwtTokenService.createToken(request.username(), role);
    }
}
