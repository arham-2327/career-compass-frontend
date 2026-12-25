import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

// Adds `Authorization: Bearer <token>` to calls to our API (never to other sites), and logs the
// user out when the server says the token is no longer valid.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) { return next(req); }

  const auth = inject(AuthService);
  const token = auth.token;
  const authed = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authed).pipe(
    catchError((err: unknown) => {
      // 401 on a protected call = expired/invalid session. (Login itself also returns 401 for a wrong password,
      // but then there is no session yet, so there is nothing to end.)
      if (err instanceof HttpErrorResponse && err.status === 401 && auth.isLoggedIn) { auth.logout(); }
      return throwError(() => err);
    })
  );
};
