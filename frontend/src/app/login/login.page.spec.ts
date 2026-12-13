import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { LoginResponse } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { LoginPage } from './login.page';

const RESPONSE: LoginResponse = {
  token: 'jwt-token',
  username: 'attendant',
  role: 'ATTENDANT',
  expiresAt: '2026-12-09T15:00:00Z',
};

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let auth: jasmine.SpyObj<AuthService>;
  let router: Router;

  function setUp(returnUrl: string | null = null, reason: string | null = null): void {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({
                ...(returnUrl ? { returnUrl } : {}),
                ...(reason ? { reason } : {}),
              }),
            },
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
  }

  function page(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function fillIn(username: string, password: string): void {
    const user = page().querySelector<HTMLInputElement>('#username')!;
    const pass = page().querySelector<HTMLInputElement>('#password')!;
    user.value = username;
    user.dispatchEvent(new Event('input'));
    pass.value = password;
    pass.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('shows field errors and does not call the API when the form is empty', () => {
    setUp();

    submit();

    expect(auth.login).not.toHaveBeenCalled();
    expect(page().querySelector('#username-error')?.textContent).toContain('Enter your username');
    expect(page().querySelector('#password-error')?.textContent).toContain('Enter your password');
    expect(page().querySelector('#username')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('signs in and goes to the start page', () => {
    setUp();
    auth.login.and.returnValue(of(RESPONSE));

    fillIn('  attendant ', 'secret');
    submit();

    expect(auth.login).toHaveBeenCalledWith('attendant', 'secret');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('goes back to the page the user came from', () => {
    setUp('/lots/3');
    auth.login.and.returnValue(of(RESPONSE));

    fillIn('attendant', 'secret');
    submit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/lots/3');
  });

  it('ignores a return address outside the app', () => {
    setUp('//evil.example.com');
    auth.login.and.returnValue(of(RESPONSE));

    fillIn('attendant', 'secret');
    submit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('explains that the session expired', () => {
    setUp('/lots/3', 'expired');

    expect(page().querySelector('.info')?.textContent).toContain('Your session has expired');
  });

  it('says so when the username or password is wrong', () => {
    setUp();
    auth.login.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    fillIn('attendant', 'wrong');
    submit();

    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Wrong username or password');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('says so when the server cannot be reached', () => {
    setUp();
    auth.login.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    fillIn('attendant', 'secret');
    submit();

    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Cannot reach the server');
  });

  it('shows and hides the password with the eye button', () => {
    setUp();
    const password = page().querySelector<HTMLInputElement>('#password')!;
    const toggle = page().querySelector<HTMLButtonElement>('.toggle-password')!;
    expect(password.type).toBe('password');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');

    toggle.click();
    fixture.detectChanges();
    expect(password.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    toggle.click();
    fixture.detectChanges();
    expect(password.type).toBe('password');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('disables the button while signing in and explains a slow server', fakeAsync(() => {
    setUp();
    const pending = new Subject<LoginResponse>();
    auth.login.and.returnValue(pending);

    fillIn('attendant', 'secret');
    submit();
    const button = page().querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(button.disabled).toBeTrue();
    expect(button.textContent).toContain('Signing in');
    expect(page().querySelector('.status')?.textContent?.trim()).toBe('');

    tick(SLOW_SERVER_AFTER_MS);
    fixture.detectChanges();
    expect(page().querySelector('.status')?.textContent).toContain('Waking up the server');

    pending.next(RESPONSE);
    pending.complete();
    fixture.detectChanges();
    expect(button.disabled).toBeFalse();
    expect(page().querySelector('.status')?.textContent?.trim()).toBe('');
  }));
});
