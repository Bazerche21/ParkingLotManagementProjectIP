import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NoticeService } from '../notice/notice.service';
import { UserRole } from './auth.models';
import { AuthService } from './auth.service';

/** Pages that need a signed-in user. Others are sent to the login page and back afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.token()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** The login page is only for users who are not signed in yet. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.token() ? inject(Router).createUrlTree(['/']) : true;
};

/**
 * Pages that only some roles may open, for example `canActivate: [roleGuard('MANAGER')]`.
 * The backend checks the role too; this guard only keeps the user out of a page that
 * would fail with 403 on every request.
 */
export function roleGuard(...roles: UserRole[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.token()) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    if (auth.hasRole(...roles)) {
      return true;
    }
    inject(NoticeService).show("You don't have access to that page.");
    return router.createUrlTree(['/']);
  };
}
