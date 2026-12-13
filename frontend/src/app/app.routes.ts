import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './auth/auth.guards';
import { LoginPage } from './login/login.page';
import { LotListPage } from './lots/lot-list.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
    title: 'Sign in · Parking Dashboard',
  },
  { path: '', component: LotListPage, canActivate: [authGuard], title: 'Parking lots · Parking Dashboard' },
  { path: '**', redirectTo: '' },
];
