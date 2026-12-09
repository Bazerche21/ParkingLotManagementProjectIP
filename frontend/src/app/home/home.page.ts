import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';

/**
 * Temporary start page after sign-in, until the lot list exists.
 * It shows who is signed in so login and logout can be checked end to end.
 */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    @if (auth.currentUser(); as user) {
      <h1>Signed in</h1>
      <p>You are signed in as <strong>{{ user.username }}</strong> ({{ user.role.toLowerCase() }}).</p>
      <button type="button" (click)="signOut()">Sign out</button>
    } @else {
      <h1>Not signed in</h1>
      <p><a routerLink="/login">Go to sign in</a></p>
    }
  `,
})
export class HomePage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
