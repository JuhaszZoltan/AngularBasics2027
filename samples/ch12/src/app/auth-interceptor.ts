import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { AuthStore } from './auth-store';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthStore);
  const user = auth.user();
  // Idegen szervernek nem küldünk tokent. A belépésnél pedig a 401 rossz jelszót jelent, nem lejárt
  // tokent.
  const isApiCall = request.url.startsWith('/api/') && request.url !== '/api/login';

  if (user === null || !isApiCall) {
    return next(request);
  }

  // A kérés nem módosítható, ezért másolat készül a plusz fejléccel.
  const signedRequest = request.clone({
    setHeaders: { Authorization: `Bearer ${user.token}` },
  });

  // A tap csak belenéz a válaszba. Ha 401 jött, a token már nem él, ezért kiléptetünk; a hiba megy
  // tovább.
  return next(signedRequest).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          auth.logOut();
        }
      },
    }),
  );
};
