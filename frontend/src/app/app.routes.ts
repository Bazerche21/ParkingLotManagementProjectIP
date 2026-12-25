import { Routes } from '@angular/router';
import { AnalyticsPage } from './analytics/analytics.page';
import { authGuard, guestGuard, roleGuard } from './auth/auth.guards';
import { LoginPage } from './login/login.page';
import { LotDetailPage } from './lots/lot-detail.page';
import { LotListPage } from './lots/lot-list.page';
import { LotMapPage } from './lots/lot-map.page';
import { RatesPage } from './rates/rates.page';
import { SessionDetailPage } from './sessions/session-detail.page';
import { SessionsPage } from './sessions/sessions.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
    title: 'Sign in · Parking Dashboard',
  },
  { path: '', component: LotListPage, canActivate: [authGuard], title: 'Parking lots · Parking Dashboard' },
  {
    path: 'lots/:id/edit',
    // For managers only, so it loads when a manager opens it, like the revenue page,
    // and stays out of everyone's first download.
    loadComponent: () => import('./lots/lot-form.page').then((m) => m.LotFormPage),
    canActivate: [roleGuard('MANAGER')],
    title: 'Edit lot · Parking Dashboard',
  },
  {
    path: 'lots/:id',
    component: LotDetailPage,
    canActivate: [authGuard],
    title: 'Lot · Parking Dashboard',
  },
  {
    path: 'lots/:id/map',
    component: LotMapPage,
    canActivate: [authGuard],
    title: 'Lot map · Parking Dashboard',
  },
  {
    path: 'sessions',
    component: SessionsPage,
    canActivate: [authGuard],
    title: 'Sessions · Parking Dashboard',
  },
  {
    path: 'sessions/:id',
    component: SessionDetailPage,
    canActivate: [authGuard],
    title: 'Session · Parking Dashboard',
  },
  {
    path: 'analytics',
    component: AnalyticsPage,
    canActivate: [authGuard],
    title: 'Analytics · Parking Dashboard',
  },
  {
    path: 'rates',
    component: RatesPage,
    canActivate: [roleGuard('MANAGER')],
    title: 'Rates · Parking Dashboard',
  },
  {
    path: 'reports',
    // Loaded only when a manager opens it, so Chart.js is not in everyone's first download.
    loadComponent: () => import('./reports/reports.page').then((m) => m.ReportsPage),
    canActivate: [roleGuard('MANAGER')],
    title: 'Revenue · Parking Dashboard',
  },
  { path: '**', redirectTo: '' },
];
