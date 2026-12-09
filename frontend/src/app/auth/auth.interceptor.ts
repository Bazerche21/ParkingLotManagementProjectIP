import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { NoticeService } from '../notice/notice.service';
import { AuthService } from './auth.service';

const LOGIN_URL = `${environment.apiUrl}/auth/login`;

/**
 * Signs every request to our API with the user's token, and handles the answers that
 * are about the session rather than the data:
 * - 401: the token is missing, expired or invalid, so the user signs in again.
 * - 403: the user is signed in but their role may not do this.
 * The token is only ever sent to our own API, never to other hosts.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notice = inject(NoticeService);

  const isApiRequest = request.url.startsWith(`${environment.apiUrl}/`);
  const isLoginRequest = request.url === LOGIN_URL;
  const token = isApiRequest && !isLoginRequest ? auth.token() : null;

  const signedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(signedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiRequest && !isLoginRequest) {
        if (error.status === 401) {
          auth.logout();
          if (!router.url.startsWith('/login')) {
            router.navigate(['/login'], {
              queryParams: { returnUrl: router.url, reason: 'expired' },
            });
          }
        } else if (error.status === 403) {
          notice.show("You don't have access to this. Ask a manager if you need it.");
        }
      }
      return throwError(() => error);
    }),
  );
};
