import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { SLOW_SERVER_AFTER_MS } from './timing';

/**
 * "Loading…", and after SLOW_SERVER_AFTER_MS also "Waking up the server": the free Render
 * server sleeps when nobody uses it, so its first answer can take up to a minute.
 *
 *   <app-loading class="state" text="Loading the lot…" />
 *
 * The timer starts when the message appears and stops when it goes away, so each page only
 * shows the component while it waits and needs no timer of its own.
 */
@Component({
  selector: 'app-loading',
  host: { role: 'status' },
  template: `
    <p>{{ text() }}</p>
    @if (slow()) {
      <p class="hint">Waking up the server. This can take up to a minute.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    p {
      margin: 0;
    }
    .hint {
      margin-top: 0.25rem;
      font-size: 0.875rem;
      color: var(--color-muted);
    }
  `,
})
export class LoadingMessage {
  readonly text = input.required<string>();
  protected readonly slow = signal(false);

  constructor() {
    const timer = setTimeout(() => this.slow.set(true), SLOW_SERVER_AFTER_MS);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
