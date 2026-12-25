import { Component, inject } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { Occupancy } from './lot.models';
import { LotsService } from './lots.service';
import { OccupancyService } from './occupancy.service';

/** A tiny page that provides the service, like the real lot pages do. */
@Component({ selector: 'app-host', template: '', providers: [OccupancyService] })
class HostPage {
  readonly live = inject(OccupancyService);
}

function counts(regular: number): Occupancy {
  return { REGULAR: regular, HANDICAPPED: 0, EV: 0 };
}

describe('OccupancyService', () => {
  let getOccupancy: jasmine.Spy<(id: number) => Observable<Occupancy>>;

  beforeEach(() => {
    getOccupancy = jasmine.createSpy('getOccupancy');
    TestBed.configureTestingModule({
      providers: [{ provide: LotsService, useValue: { getOccupancy } }],
    });
  });

  function createHost() {
    const fixture = TestBed.createComponent(HostPage);
    return { fixture, live: fixture.componentInstance.live };
  }

  it('shows the first numbers right away, without asking the server again', () => {
    const { fixture, live } = createHost();

    live.watch(1, counts(40));

    expect(live.occupancy()).toEqual(counts(40));
    expect(live.lastUpdated()).not.toBeNull();
    expect(live.refreshFailed()).toBeFalse();
    expect(getOccupancy).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('polls the lot it watches every 15 seconds', fakeAsync(() => {
    getOccupancy.and.returnValue(of(counts(41)));
    const { fixture, live } = createHost();

    live.watch(7, counts(40));
    tick(POLL_INTERVAL_MS - 1);
    expect(getOccupancy).not.toHaveBeenCalled();

    tick(1);
    expect(getOccupancy).toHaveBeenCalledOnceWith(7);
    expect(live.occupancy()).toEqual(counts(41));
    fixture.destroy();
  }));

  it('also runs the extra refresh on every poll', fakeAsync(() => {
    getOccupancy.and.returnValue(of(counts(41)));
    const onEachPoll = jasmine.createSpy('onEachPoll');
    const { fixture, live } = createHost();

    live.watch(1, counts(40), onEachPoll);
    tick(POLL_INTERVAL_MS * 2);

    expect(onEachPoll).toHaveBeenCalledTimes(2);
    fixture.destroy();
  }));

  it('never lets an older answer replace a newer one', () => {
    const slow = new Subject<Occupancy>();
    const fast = new Subject<Occupancy>();
    getOccupancy.and.returnValues(slow, fast);
    const { fixture, live } = createHost();
    live.watch(1, counts(40));

    live.refresh(); // request 1, answers late
    live.refresh(); // request 2, answers first
    fast.next(counts(45));
    slow.next(counts(42));

    expect(live.occupancy()).toEqual(counts(45));
    fixture.destroy();
  });

  it('keeps the last numbers when a refresh fails, and clears the warning on the next success', () => {
    getOccupancy.and.returnValues(throwError(() => new Error('offline')), of(counts(43)));
    const { fixture, live } = createHost();
    live.watch(1, counts(40));

    live.refresh();
    expect(live.occupancy()).toEqual(counts(40));
    expect(live.refreshFailed()).toBeTrue();

    live.refresh();
    expect(live.occupancy()).toEqual(counts(43));
    expect(live.refreshFailed()).toBeFalse();
    fixture.destroy();
  });

  it('does nothing on refresh before it knows which lot to watch', () => {
    const { fixture, live } = createHost();

    live.refresh();

    expect(getOccupancy).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('stops polling when the page is closed', fakeAsync(() => {
    getOccupancy.and.returnValue(of(counts(41)));
    const { fixture, live } = createHost();
    live.watch(1, counts(40));

    fixture.destroy();
    tick(POLL_INTERVAL_MS * 3);

    expect(getOccupancy).not.toHaveBeenCalled();
  }));

  it('starts only one timer when watch is called again', fakeAsync(() => {
    getOccupancy.and.returnValue(of(counts(41)));
    const { fixture, live } = createHost();

    live.watch(1, counts(40));
    live.watch(1, counts(40));
    tick(POLL_INTERVAL_MS);

    expect(getOccupancy).toHaveBeenCalledTimes(1);
    fixture.destroy();
  }));
});
