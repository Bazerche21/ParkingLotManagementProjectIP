export type UserRole = 'ATTENDANT' | 'MANAGER';

export interface LoginRequest {
  username: string;
  password: string;
}

/** What POST /auth/login returns. `expiresAt` is an ISO date-time in UTC. */
export interface LoginResponse {
  token: string;
  username: string;
  role: UserRole;
  expiresAt: string;
}

/** The signed-in user as the app keeps it (same shape as the login response). */
export type AuthSession = LoginResponse;
