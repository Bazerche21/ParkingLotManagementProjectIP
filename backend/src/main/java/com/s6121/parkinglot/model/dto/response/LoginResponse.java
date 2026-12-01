package com.s6121.parkinglot.model.dto.response;

import com.s6121.parkinglot.model.enums.UserRole;

import java.time.Instant;

public record LoginResponse(String token, String username, UserRole role, Instant expiresAt) {
}
