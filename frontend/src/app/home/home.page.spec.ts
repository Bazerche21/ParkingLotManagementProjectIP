import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthSession } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { HomePage } from './home.page';

describe('HomePage', () => {
  it('shows who is signed in', () => {
    const currentUser = signal<AuthSession | null>({
      token: 'jwt-token',
      username: 'manager',
      role: 'MANAGER',
      expiresAt: '2026-12-09T15:00:00Z',
    });
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [{ provide: AuthService, useValue: { currentUser } }],
    });
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('manager');
  });
});
