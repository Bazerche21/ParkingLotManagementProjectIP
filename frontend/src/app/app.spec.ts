import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { NoticeService } from './notice/notice.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows the app name in the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('header')?.textContent).toContain('Parking Dashboard');
  });

  it('shows an app-wide notice that can be dismissed', () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(NoticeService).show("You don't have access to this.");
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.notice[role="alert"]')?.textContent).toContain("You don't have access");

    compiled.querySelector<HTMLButtonElement>('.notice button')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.notice')).toBeNull();
  });

  it('has a main landmark that the skip link points to', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const skipLink = compiled.querySelector('a.skip-link');
    expect(skipLink?.getAttribute('href')).toBe('#main');
    expect(compiled.querySelector('main#main')).toBeTruthy();
  });
});
