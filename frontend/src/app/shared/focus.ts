import { Injector, afterNextRender } from '@angular/core';

/**
 * Moves keyboard focus to the element with this id as soon as Angular has drawn the change
 * that creates it. Used when a button disappears (for example "Check out" turning into
 * "Confirm check-out" and "Cancel"), so a keyboard user isn't dropped back to the top.
 */
export function focusAfterRender(injector: Injector, id: string): void {
  afterNextRender(() => document.getElementById(id)?.focus(), { injector });
}
