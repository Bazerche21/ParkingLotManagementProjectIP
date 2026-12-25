import { Component, signal } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LoadingMessage } from './loading-message';
import { SLOW_SERVER_AFTER_MS } from './timing';

@Component({
  imports: [LoadingMessage],
  template: `
    @if (waiting()) {
      <app-loading text="Loading the lot…" />
    }
  `,
})
class HostPage {
  readonly waiting = signal(true);
}

describe('LoadingMessage', () => {
  function render() {
    const fixture = TestBed.createComponent(HostPage);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('says what is loading, as a status for screen readers', fakeAsync(() => {
    const { fixture, page } = render();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('Loading the lot…');
    expect(page.textContent).not.toContain('Waking up the server');
    fixture.destroy();
  }));

  it('explains a sleeping server after a few seconds', fakeAsync(() => {
    const { fixture, page } = render();

    tick(SLOW_SERVER_AFTER_MS - 1);
    fixture.detectChanges();
    expect(page.textContent).not.toContain('Waking up the server');

    tick(1);
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Waking up the server');
    fixture.destroy();
  }));

  it('stops its timer when the page has its answer', fakeAsync(() => {
    const clearTimeoutSpy = spyOn(window, 'clearTimeout').and.callThrough();
    const { fixture, page } = render();

    fixture.componentInstance.waiting.set(false);
    fixture.detectChanges();

    expect(page.textContent).not.toContain('Loading');
    expect(clearTimeoutSpy).toHaveBeenCalled();
    fixture.destroy();
  }));
});
