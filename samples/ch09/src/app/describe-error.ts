import { HttpErrorResponse } from '@angular/common/http';

// Ilyen alakban küldi a hibát a szerver.
interface ApiError {
  readonly title: string;
  readonly errors?: Record<string, string>;
}

// 400–499: a szerver megértette a kérést, és elutasította. Minden más üzemzavar.
export function isRejected(error: unknown): error is HttpErrorResponse {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
}

// Elutasításnál a szerver indoka jelenik meg, üzemzavarnál egy általános mondat.
export function describeError(error: unknown): string {
  return isRejected(error)
    ? (error.error as ApiError).title
    : 'A kamra most nem érhető el. Próbáld meg egy perc múlva.';
}

// Egyetlen mező hibája, vagy undefined, ha azzal nincs baj.
export function fieldError(error: unknown, field: string): string | undefined {
  return isRejected(error) ? (error.error as ApiError).errors?.[field] : undefined;
}
