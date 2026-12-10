import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './auth/auth.guards';
import { HomePage } from './home/home.page';
import { LoginPage } from './login/login.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
    title: 'Sign in · Parking Dashboard',
  },
  { path: '', component: HomePage, canActivate: [authGuard], title: 'Parking Dashboard' },
  { path: '**', redirectTo: '' },
];
