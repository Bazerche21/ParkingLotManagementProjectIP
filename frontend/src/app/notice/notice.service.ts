import { Injectable, signal } from '@angular/core';

/** One app-wide message, shown in the banner under the header (for example a 403). */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private readonly current = signal<string | null>(null);

  readonly message = this.current.asReadonly();

  show(message: string): void {
    this.current.set(message);
  }

  dismiss(): void {
    this.current.set(null);
  }
}
