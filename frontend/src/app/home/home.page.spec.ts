import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthSession } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { HomePage } from './home.page';

describe('HomePage', () => {
  it('shows who is signed in and signs out', () => {
    const currentUser = signal<AuthSession | null>({
      token: 'jwt-token',
      username: 'manager',
      role: 'MANAGER',
      expiresAt: '2026-12-09T15:00:00Z',
    });
    const auth = { currentUser, logout: jasmine.createSpy('logout') };
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.textContent).toContain('manager');
    page.querySelector('button')!.click();

    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
