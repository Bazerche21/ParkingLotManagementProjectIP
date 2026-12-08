import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, LoginRequest, LoginResponse, UserRole } from './auth.models';

const STORAGE_KEY = 'parking.session';

/**
 * Holds who is signed in. The session lives in a signal so every component that reads it
 * updates on login and logout, and in localStorage so a page refresh keeps the user
 * signed in until the token expires.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthSession | null>(readStoredSession());

  readonly currentUser = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly role = computed<UserRole | null>(() => this.session()?.role ?? null);

  login(username: string, password: string): Observable<LoginResponse> {
    const body: LoginRequest = { username, password };
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, body)
      .pipe(tap((response) => this.startSession(response)));
  }

  logout(): void {
    removeStoredSession();
    this.session.set(null);
  }

  /** The token for API calls, or null. An expired session is ended here. */
  token(): string | null {
    const current = this.session();
    if (!current) {
      return null;
    }
    if (isExpired(current)) {
      this.logout();
      return null;
    }
    return current.token;
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  private startSession(response: LoginResponse): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(response));
    } catch {
      // Storage can be unavailable (private mode, full); the session then lasts until refresh.
    }
    this.session.set(response);
  }
}

function isExpired(session: AuthSession): boolean {
  const expiresAt = Date.parse(session.expiresAt);
  return Number.isNaN(expiresAt) || expiresAt <= Date.now();
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isSession(parsed) && !isExpired(parsed)) {
      return parsed;
    }
  } catch {
    // Unreadable or malformed storage counts as signed out.
  }
  removeStoredSession();
  return null;
}

function removeStoredSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to remove if storage is unavailable.
  }
}

function isSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    typeof v['token'] === 'string' &&
    typeof v['username'] === 'string' &&
    (v['role'] === 'ATTENDANT' || v['role'] === 'MANAGER') &&
    typeof v['expiresAt'] === 'string'
  );
}
