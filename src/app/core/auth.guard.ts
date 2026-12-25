import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Student pages need a logged-in user. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn ? true : inject(Router).createUrlTree(['/login']);
};

/** Login / register pages are pointless when already logged in. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn ? inject(Router).createUrlTree([auth.isAdmin ? '/admin' : '/student/dashboard']) : true;
};

/** Admin pages need the ADMIN role. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn) { return inject(Router).createUrlTree(['/login']); }
  return auth.isAdmin ? true : inject(Router).createUrlTree(['/student/dashboard']);
};
