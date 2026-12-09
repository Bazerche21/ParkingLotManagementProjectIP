import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { NoticeService } from '../notice/notice.service';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;
  let notice: NoticeService;
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['token', 'logout']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    notice = TestBed.inject(NoticeService);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOnProperty(router, 'url', 'get').and.returnValue('/lots/3');
  });

  afterEach(() => backend.verify());

  it('adds the token to requests to our API', () => {
    auth.token.and.returnValue('jwt-token');

    http.get(`${environment.apiUrl}/lots`).subscribe();

    const request = backend.expectOne(`${environment.apiUrl}/lots`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    request.flush([]);
  });

  it('sends no token when nobody is signed in', () => {
    auth.token.and.returnValue(null);

    http.get(`${environment.apiUrl}/lots`).subscribe();

    const request = backend.expectOne(`${environment.apiUrl}/lots`);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush([]);
  });

  it('never sends the token to other hosts', () => {
    auth.token.and.returnValue('jwt-token');

    http.get('https://example.com/data').subscribe();

    const request = backend.expectOne('https://example.com/data');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({});
  });

  it('signs out and asks to sign in again when the API answers 401', () => {
    auth.token.and.returnValue('expired-token');
    let error: HttpErrorResponse | undefined;

    http.get(`${environment.apiUrl}/lots`).subscribe({ error: (e) => (error = e) });
    backend
      .expectOne(`${environment.apiUrl}/lots`)
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/lots/3', reason: 'expired' },
    });
    expect(error?.status).toBe(401);
  });

  it('leaves a 401 from the login request to the login page', () => {
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe({ error: () => undefined });
    backend
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'Invalid username or password' }, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token).not.toHaveBeenCalled();
    expect(auth.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('explains a 403 without signing out', () => {
    auth.token.and.returnValue('jwt-token');

    http.get(`${environment.apiUrl}/reports/daily-revenue`).subscribe({ error: () => undefined });
    backend
      .expectOne(`${environment.apiUrl}/reports/daily-revenue`)
      .flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(notice.message()).toContain("You don't have access");
    expect(auth.logout).not.toHaveBeenCalled();
  });
});
