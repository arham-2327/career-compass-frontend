import { Routes } from '@angular/router';
import { adminGuard } from '../core/auth.guard';

// The whole admin panel is lazy-loaded and only reachable by an ADMIN account.
export const adminRoutes: Routes = [
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin.module').then((m) => m.AdminModule)
  }
];
