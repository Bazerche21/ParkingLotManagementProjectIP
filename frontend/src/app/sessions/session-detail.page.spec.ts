import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/auth.models';
import { NoticeService } from '../notice/notice.service';
import { RatesService } from '../rates/rates.service';
import { ParkingSession } from './session.models';
import { SessionDetailPage } from './session-detail.page';
import { SessionsService } from './sessions.service';

const PARKED: ParkingSession = {
  id: 7,
  lotId: 1,
  lotName: 'Parking Novo Lisice 1',
  vehicleType: 'EV',
  licensePlate: 'SK 1234 AB',
  checkInAt: '2026-12-17T08:00:00Z',
  checkOutAt: null,
  totalFee: null,
  status: 'ACTIVE',
};

const CLOSED: ParkingSession = {
  ...PARKED,
  checkOutAt: '2026-12-17T10:15:00Z',
  totalFee: 6,
  status: 'CLOSED',
};

describe('SessionDetailPage', () => {
  let fixture: ComponentFixture<SessionDetailPage>;
  let getSession: jasmine.Spy<(id: number) => Observable<ParkingSession>>;
  let checkOut: jasmine.Spy;
  let deleteSession: jasmine.Spy;
  let navigate: jasmine.Spy;
  let notice: NoticeService;

  function render(id: string, role: UserRole = 'ATTENDANT'): HTMLElement {
    TestBed.configureTestingModule({
      imports: [SessionDetailPage],
      providers: [
        provideRouter([]),
        { provide: SessionsService, useValue: { getSession, checkOut, deleteSession } },
        { provide: AuthService, useValue: { hasRole: (...roles: UserRole[]) => roles.includes(role) } },
        { provide: RatesService, useValue: { getRates: () => of([{ id: 1, vehicleType: 'EV', hourlyRate: 1.5 }]) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    notice = TestBed.inject(NoticeService);
    fixture = TestBed.createComponent(SessionDetailPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function button(page: HTMLElement, text: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll('button')).find((b) => b.textContent?.includes(text));
  }

  beforeEach(() => {
    getSession = jasmine.createSpy('getSession').and.returnValue(of(PARKED));
    checkOut = jasmine.createSpy('checkOut').and.returnValue(of(CLOSED));
    deleteSession = jasmine.createSpy('deleteSession').and.returnValue(of(undefined));
  });

  it('shows the session', () => {
    getSession.and.returnValue(of(CLOSED));

    const page = render('7');

    expect(getSession).toHaveBeenCalledWith(7);
    expect(page.querySelector('h1')?.textContent).toContain('SK 1234 AB');
    expect(page.querySelector('.status')?.textContent).toContain('Left');
    const details = page.querySelector('.details')?.textContent ?? '';
    expect(details).toContain('Parking Novo Lisice 1');
    expect(details).toContain('EV charging');
    expect(details).toContain('2 h 15 min');
    expect(details).toContain('6.00');
    expect(page.querySelector('.details a')?.getAttribute('href')).toBe('/lots/1');
  });

  it('checks a parked car out and shows the closed session', () => {
    const page = render('7');
    expect(page.querySelector('.status')?.textContent).toContain('Parked now');

    button(page, 'Check out')!.click();
    fixture.detectChanges();

    expect(checkOut).toHaveBeenCalledWith(7);
    expect(page.querySelector('.message.success')?.textContent).toContain('SK 1234 AB checked out');
    expect(page.querySelector('.status')?.textContent).toContain('Left');
    expect(button(page, 'Check out')).toBeUndefined();
  });

  it('disables the button while checking out, so it cannot be sent twice', () => {
    const pending = new Subject<ParkingSession>();
    checkOut.and.returnValue(pending);
    const page = render('7');

    button(page, 'Check out')!.click();
    fixture.detectChanges();

    expect(button(page, 'Checking out')!.disabled).toBeTrue();
  });

  it('reloads the session when it was already checked out elsewhere', () => {
    checkOut.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    getSession.and.returnValues(of(PARKED), of(CLOSED));
    const page = render('7');

    button(page, 'Check out')!.click();
    fixture.detectChanges();

    expect(page.querySelector('.message.error')?.textContent).toContain('already checked out');
    expect(getSession).toHaveBeenCalledTimes(2);
    expect(page.querySelector('.status')?.textContent).toContain('Left');
  });

  it('does not offer delete to an attendant', () => {
    expect(button(render('7', 'ATTENDANT'), 'Delete')).toBeUndefined();
  });

  it('lets a manager delete after confirming, then goes back to the list', () => {
    const page = render('7', 'MANAGER');

    button(page, 'Delete session')!.click();
    fixture.detectChanges();
    expect(deleteSession).not.toHaveBeenCalled();
    expect(page.querySelector('[role="alertdialog"]')?.textContent).toContain('Delete the session of SK 1234 AB?');

    button(page, 'Yes, delete')!.click();

    expect(deleteSession).toHaveBeenCalledWith(7);
    expect(notice.message()).toContain('SK 1234 AB was deleted');
    expect(navigate).toHaveBeenCalledWith(['/sessions']);
  });

  it('deletes nothing when the manager cancels', () => {
    const page = render('7', 'MANAGER');

    button(page, 'Delete session')!.click();
    fixture.detectChanges();
    button(page, 'Cancel')!.click();
    fixture.detectChanges();

    expect(deleteSession).not.toHaveBeenCalled();
    expect(page.querySelector('[role="alertdialog"]')).toBeNull();
    expect(button(page, 'Delete session')).toBeDefined();
  });

  it('says so when deleting fails', () => {
    deleteSession.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const page = render('7', 'MANAGER');

    button(page, 'Delete session')!.click();
    fixture.detectChanges();
    button(page, 'Yes, delete')!.click();
    fixture.detectChanges();

    expect(page.querySelector('.message.error')?.textContent).toContain('could not be deleted');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows "not found" for a deleted or unknown session', () => {
    getSession.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    expect(render('99').textContent).toContain('Session not found');
  });

  it('shows "not found" without asking the server when the id is not a number', () => {
    const page = render('abc');

    expect(getSession).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Session not found');
  });

  it('offers to try again when the session could not be loaded', () => {
    getSession.and.returnValues(throwError(() => new HttpErrorResponse({ status: 0 })), of(PARKED));
    const page = render('7');

    button(page, 'Try again')!.click();
    fixture.detectChanges();

    expect(page.querySelector('h1')?.textContent).toContain('SK 1234 AB');
  });

  it('shows what a parked car would pay if it left now', () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-12-17T10:15:00Z')); // 2 h 15 min after the check-in
    try {
      const details = render('7').querySelector('.details')?.textContent?.replace(/\s+/g, ' ') ?? '';

      expect(details).toContain('About 4.50 if it leaves now');
      expect(details).toContain('3 hours × 1.50');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  describe('keyboard', () => {
    it('starts the delete confirmation on the safe choice, Cancel', () => {
      const page = render('7', 'MANAGER');

      button(page, 'Delete session')!.click();
      fixture.detectChanges();

      expect(document.activeElement).toBe(button(page, 'Cancel')!);
    });

    it('closes the confirmation with Escape and goes back to "Delete session"', () => {
      const page = render('7', 'MANAGER');
      button(page, 'Delete session')!.click();
      fixture.detectChanges();

      page.querySelector('[role="alertdialog"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();

      expect(page.querySelector('[role="alertdialog"]')).toBeNull();
      expect(document.activeElement).toBe(button(page, 'Delete session')!);
      expect(deleteSession).not.toHaveBeenCalled();
    });
  });
});
