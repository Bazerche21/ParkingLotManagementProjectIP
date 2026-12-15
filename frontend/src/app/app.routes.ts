import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './auth/auth.guards';
import { LoginPage } from './login/login.page';
import { LotDetailPage } from './lots/lot-detail.page';
import { LotListPage } from './lots/lot-list.page';
import { LotMapPage } from './lots/lot-map.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
    title: 'Sign in · Parking Dashboard',
  },
  { path: '', component: LotListPage, canActivate: [authGuard], title: 'Parking lots · Parking Dashboard' },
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
  { path: '**', redirectTo: '' },
];
