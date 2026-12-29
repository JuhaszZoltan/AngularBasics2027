import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth-store';

export const caretakerGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  // true: mehet. UrlTree: máshová visszük, a returnUrl pedig megjegyzi, hová indult.
  return (
    auth.isCaretaker() ||
    router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};
