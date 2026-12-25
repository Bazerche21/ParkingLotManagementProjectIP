import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { AuthSession, UserRole } from './auth/auth.models';
import { AuthService } from './auth/auth.service';
import { NoticeService } from './notice/notice.service';

describe('App', () => {
  const currentUser = signal<AuthSession | null>(null);
  const role = signal<UserRole | null>(null);
  let logout: jasmine.Spy;

  function signInAs(userRole: UserRole): void {
    currentUser.set({
      token: 'jwt-token',
      username: userRole.toLowerCase(),
      role: userRole,
      expiresAt: '2026-12-10T15:00:00Z',
    });
    role.set(userRole);
  }

  beforeEach(async () => {
    currentUser.set(null);
    role.set(null);
    logout = jasmine.createSpy('logout');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser, role, logout } },
      ],
    }).compileComponents();
  });

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the app name in the header', () => {
    expect(render().querySelector('header')?.textContent).toContain('Parking Dashboard');
  });

  it('shows no menu or user while signed out', () => {
    const page = render();
    expect(page.querySelector('nav')).toBeNull();
    expect(page.querySelector('.app-user')).toBeNull();
  });

  it('shows the menu, the user and their role once signed in', () => {
    signInAs('ATTENDANT');
    const page = render();

    expect(page.querySelector('nav[aria-label="Main"]')?.textContent).toContain('Lots');
    expect(page.querySelector('.app-role')?.textContent).toContain('Attendant');
  });

  it('does not repeat a username that is the same as the role', () => {
    signInAs('MANAGER'); // username "manager"
    const page = render();

    expect(page.querySelector('.app-user')?.textContent?.match(/manager/gi)?.length).toBe(1);
  });

  it('shows a username that differs from the role', () => {
    signInAs('ATTENDANT');
    currentUser.update((user) => (user ? { ...user, username: 'matej' } : user));
    const page = render();

    expect(page.querySelector('.app-user')?.textContent).toContain('matej');
    expect(page.querySelector('.app-role')?.textContent).toContain('Attendant');
  });

  it('signs out and goes to the login page', () => {
    signInAs('MANAGER');
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    const page = render();

    page.querySelector<HTMLButtonElement>('.app-user button')!.click();

    expect(logout).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('shows an app-wide notice that can be dismissed', () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(NoticeService).show("You don't have access to this.");
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.notice[role="alert"]')?.textContent).toContain("You don't have access");

    compiled.querySelector<HTMLButtonElement>('.notice button')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.notice')).toBeNull();
  });

  it('has a main landmark that the skip link points to', () => {
    const page = render();
    expect(page.querySelector('a.skip-link')?.getAttribute('href')).toBe('#main');
    expect(page.querySelector('main#main')).toBeTruthy();
  });

  it('skips to the main area without leaving the page', () => {
    signInAs('MANAGER');
    const page = render();
    const click = new MouseEvent('click', { cancelable: true, bubbles: true });

    page.querySelector('.skip-link')!.dispatchEvent(click);

    expect(click.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(page.querySelector('#main'));
  });
});
