import { Routes } from '@angular/router';
import { HomePage } from './home/home.page';
import { LoginPage } from './login/login.page';

export const routes: Routes = [
  { path: 'login', component: LoginPage, title: 'Sign in · Parking Dashboard' },
  { path: '', component: HomePage, title: 'Parking Dashboard' },
  { path: '**', redirectTo: '' },
];
