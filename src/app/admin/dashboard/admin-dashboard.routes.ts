import { Routes } from '@angular/router';
import { AdminDashboardPage } from './admin-dashboard.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const adminDashboardRoutes: Routes = [
  { path: '', pathMatch: 'full', component: AdminDashboardPage, data: { section: 'Overview', title: 'Dashboard' } }
];
