import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../auth/auth.service';

/** After this long without an answer, the free Render server is probably waking up. */
export const SLOW_SERVER_AFTER_MS = 5000;

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected readonly submitting = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly serverIsSlow = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly sessionExpired =
    this.route.snapshot.queryParamMap.get('reason') === 'expired';

  private slowServerTimer: ReturnType<typeof setTimeout> | undefined;

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, password } = this.form.getRawValue();
    this.errorMessage.set(null);
    this.submitting.set(true);
    this.slowServerTimer = setTimeout(() => this.serverIsSlow.set(true), SLOW_SERVER_AFTER_MS);

    this.auth
      .login(username.trim(), password)
      .pipe(finalize(() => this.stopWaiting()))
      .subscribe({
        next: () => this.router.navigateByUrl(this.returnUrl()),
        error: (error: HttpErrorResponse) => this.errorMessage.set(messageFor(error)),
      });
  }

  protected togglePasswordVisible(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected showError(field: 'username' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  ngOnDestroy(): void {
    clearTimeout(this.slowServerTimer);
  }

  private stopWaiting(): void {
    clearTimeout(this.slowServerTimer);
    this.submitting.set(false);
    this.serverIsSlow.set(false);
  }

  /** Where to go after signing in. Only paths inside this app are accepted. */
  private returnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    return returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/';
  }
}

function messageFor(error: HttpErrorResponse): string {
  if (error.status === 401) {
    return 'Wrong username or password.';
  }
  if (error.status === 0) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return `Something went wrong on the server (error ${error.status}). Please try again.`;
}
