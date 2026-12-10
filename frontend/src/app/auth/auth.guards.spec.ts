import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { NoticeService } from '../notice/notice.service';
import { UserRole } from './auth.models';
import { authGuard, guestGuard, roleGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('route guards', () => {
  let token: string | null;
  let role: UserRole | null;

  beforeEach(() => {
    token = null;
    role = null;
    const auth = {
      token: () => token,
      hasRole: (...roles: UserRole[]) => role !== null && roles.includes(role),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  function run(guard: CanActivateFn, url = '/rates'): boolean | UrlTree {
    const state = { url } as RouterStateSnapshot;
    return TestBed.runInInjectionContext(
      () => guard({} as ActivatedRouteSnapshot, state) as boolean | UrlTree,
    );
  }

  function asUrl(result: boolean | UrlTree): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  describe('authGuard', () => {
    it('lets a signed-in user through', () => {
      token = 'jwt-token';
      expect(run(authGuard)).toBeTrue();
    });

    it('sends a signed-out user to the login page and remembers where they wanted to go', () => {
      expect(asUrl(run(authGuard, '/lots/3'))).toBe('/login?returnUrl=%2Flots%2F3');
    });
  });

  describe('guestGuard', () => {
    it('shows the login page to a signed-out user', () => {
      expect(run(guestGuard, '/login')).toBeTrue();
    });

    it('sends a signed-in user to the start page', () => {
      token = 'jwt-token';
      expect(asUrl(run(guestGuard, '/login'))).toBe('/');
    });
  });

  describe('roleGuard', () => {
    it('lets a manager open a manager page', () => {
      token = 'jwt-token';
      role = 'MANAGER';
      expect(run(roleGuard('MANAGER'))).toBeTrue();
    });

    it('keeps an attendant out of a manager page and explains why', () => {
      token = 'jwt-token';
      role = 'ATTENDANT';

      expect(asUrl(run(roleGuard('MANAGER')))).toBe('/');
      expect(TestBed.inject(NoticeService).message()).toContain("You don't have access");
    });

    it('sends a signed-out user to the login page first', () => {
      expect(asUrl(run(roleGuard('MANAGER')))).toBe('/login?returnUrl=%2Frates');
    });
  });
});
