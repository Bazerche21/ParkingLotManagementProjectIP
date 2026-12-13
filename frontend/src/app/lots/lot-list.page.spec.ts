import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot } from './lot.models';
import { LotListPage } from './lot-list.page';
import { LotsService } from './lots.service';

const ASNOM: Lot = {
  id: 1,
  name: 'Parking Asnom 174',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

describe('LotListPage', () => {
  let fixture: ComponentFixture<LotListPage>;
  let getLots: jasmine.Spy<() => Observable<Lot[]>>;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotListPage],
      providers: [provideRouter([]), { provide: LotsService, useValue: { getLots } }],
    });
    fixture = TestBed.createComponent(LotListPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    getLots = jasmine.createSpy('getLots');
  });

  it('shows the lots once they are loaded', () => {
    getLots.and.returnValue(of([ASNOM]));

    const page = render();

    expect(page.querySelectorAll('app-lot-card').length).toBe(1);
    expect(page.textContent).toContain('Parking Asnom 174');
  });

  it('says so when there are no lots', () => {
    getLots.and.returnValue(of([]));

    expect(render().textContent).toContain('There are no parking lots yet');
  });

  it('shows a loading message and explains a slow server', fakeAsync(() => {
    const pending = new Subject<Lot[]>();
    getLots.and.returnValue(pending);

    const page = render();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Loading lots');
    expect(page.textContent).not.toContain('Waking up the server');

    tick(SLOW_SERVER_AFTER_MS);
    fixture.detectChanges();
    expect(page.textContent).toContain('Waking up the server');

    pending.next([ASNOM]);
    pending.complete();
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')).toBeNull();
  }));

  it('shows an error and loads again when asked', () => {
    getLots.and.returnValues(
      throwError(() => new HttpErrorResponse({ status: 500 })),
      of([ASNOM]),
    );

    const page = render();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(getLots).toHaveBeenCalledTimes(2);
    expect(page.textContent).toContain('Parking Asnom 174');
  });

  it('says when the server cannot be reached', () => {
    getLots.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    expect(render().querySelector('[role="alert"]')?.textContent).toContain('Cannot reach the server');
  });
});
