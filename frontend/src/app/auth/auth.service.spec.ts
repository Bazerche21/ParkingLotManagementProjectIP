import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { LoginResponse } from './auth.models';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'parking.session';
const NOW = new Date('2026-12-08T18:00:00Z');

function managerLogin(expiresAt = '2026-12-08T19:00:00Z'): LoginResponse {
  return { token: 'jwt-token', username: 'manager', role: 'MANAGER', expiresAt };
}

describe('AuthService', () => {
  let http: HttpTestingController;

  function createService(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    localStorage.clear();
    jasmine.clock().install();
    jasmine.clock().mockDate(NOW);
  });

  afterEach(() => {
    http.verify();
    jasmine.clock().uninstall();
    localStorage.clear();
  });

  it('starts signed out when nothing is stored', () => {
    const auth = createService();

    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.role()).toBeNull();
    expect(auth.token()).toBeNull();
  });

  it('signs in with the API and keeps the session', () => {
    const auth = createService();

    auth.login('manager', 'secret').subscribe();
    const request = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'manager', password: 'secret' });
    request.flush(managerLogin());

    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.role()).toBe('MANAGER');
    expect(auth.token()).toBe('jwt-token');
    expect(auth.hasRole('MANAGER')).toBeTrue();
    expect(auth.hasRole('ATTENDANT')).toBeFalse();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(managerLogin());
  });

  it('stays signed out when the API rejects the credentials', () => {
    const auth = createService();
    let failed = false;

    auth.login('manager', 'wrong').subscribe({ error: () => (failed = true) });
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'Invalid username or password' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBeTrue();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('signs out and forgets the stored session', () => {
    const auth = createService();
    auth.login('manager', 'secret').subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(managerLogin());

    auth.logout();

    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.token()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('restores a stored session after a page refresh', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(managerLogin()));

    const auth = createService();

    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.currentUser()?.username).toBe('manager');
  });

  it('ignores a stored session that has already expired', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(managerLogin('2026-12-08T17:59:00Z')));

    const auth = createService();

    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('ignores stored data that is not a valid session', () => {
    localStorage.setItem(STORAGE_KEY, '{"token":"x","role":"ADMIN"}');

    const auth = createService();

    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('ends the session when the token expires while the app is open', () => {
    const auth = createService();
    auth.login('manager', 'secret').subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(managerLogin());

    jasmine.clock().mockDate(new Date('2026-12-08T19:00:01Z'));

    expect(auth.token()).toBeNull();
    expect(auth.isLoggedIn()).toBeFalse();
  });
});
