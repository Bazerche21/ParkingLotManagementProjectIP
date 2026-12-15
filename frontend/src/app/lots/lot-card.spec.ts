import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Lot } from './lot.models';
import { LotCard } from './lot-card';

describe('LotCard', () => {
  function render(lot: Lot): HTMLElement {
    TestBed.configureTestingModule({ imports: [LotCard], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LotCard);
    fixture.componentRef.setInput('lot', lot);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the name, the total and each capacity, and links to the lot', () => {
    const card = render({
      id: 1,
      name: 'Parking Novo Lisice 1',
      regularCapacity: 90,
      handicappedCapacity: 4,
      evCapacity: 2,
    });

    expect(card.querySelector('h2')?.textContent).toContain('Parking Novo Lisice 1');
    expect(card.querySelector('.total')?.textContent).toContain('96 spaces');
    expect(card.querySelectorAll('dd')[0].textContent).toContain('90');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/lots/1');
  });

  it('shows how full the lot is now when that is known', () => {
    TestBed.configureTestingModule({ imports: [LotCard], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LotCard);
    fixture.componentRef.setInput('lot', {
      id: 1,
      name: 'Parking Novo Lisice 1',
      regularCapacity: 90,
      handicappedCapacity: 4,
      evCapacity: 2,
    });
    fixture.componentRef.setInput('occupied', 84);
    fixture.detectChanges();
    const card = fixture.nativeElement as HTMLElement;

    expect(card.querySelector('.now-text')?.textContent).toContain('84');
    expect(card.querySelector('.free')?.textContent).toContain('12 free');
    expect(card.querySelector('[role="meter"]')?.getAttribute('aria-valuenow')).toBe('84');
  });

  it('shows a dash where no capacity is set', () => {
    const card = render({ id: 2, name: 'Small lot', regularCapacity: 10, handicappedCapacity: null, evCapacity: null });

    expect(card.querySelector('.total')?.textContent).toContain('10 spaces');
    expect(card.querySelectorAll('dd')[2].textContent).toContain('–');
  });
});
