import { HttpErrorResponse } from '@angular/common/http';

interface ApiError {
  readonly title: string;
  readonly errors?: Record<string, string | readonly string[]>;
}

// 400–499: a szerver megértette a kérést, és elutasította. Minden más üzemzavar.
export function isRejected(error: unknown): error is HttpErrorResponse {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
}

export function describeError(error: unknown): string {
  if (!isRejected(error)) {
    return 'A bolt most nem érhető el. Próbáld meg egy perc múlva.';
  }

  const { title, errors = {} } = error.error as ApiError;
  // Ha van mezőhiba, az pontosabb a címnél.
  return Object.values(errors).flat().at(0) ?? title;
}

// Egyetlen mező hibája. A szerver nagybetűs kulcsot küld, a mi mezőink kisbetűsek.
export function fieldError(error: unknown, field: string): string | undefined {
  const errors = isRejected(error) ? ((error.error as ApiError).errors ?? {}) : {};
  const key = Object.keys(errors).find((name) => name.toLowerCase() === field.toLowerCase());

  return key === undefined ? undefined : [errors[key]].flat().at(0);
}
