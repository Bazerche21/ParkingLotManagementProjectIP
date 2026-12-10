import { Component, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

/**
 * Temporary start page after sign-in, until the lot list exists.
 * It shows who is signed in so login and logout can be checked end to end.
 */
@Component({
  selector: 'app-home-page',
  template: `
    @if (auth.currentUser(); as user) {
      <h1>Signed in</h1>
      <p>You are signed in as <strong>{{ user.username }}</strong> ({{ user.role.toLowerCase() }}).</p>
    }
  `,
})
export class HomePage {
  protected readonly auth = inject(AuthService);
}
