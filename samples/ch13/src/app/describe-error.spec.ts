import { HttpErrorResponse } from '@angular/common/http';
import { fieldError } from './describe-error';

describe('fieldError', () => {
  function reject(errors: unknown): HttpErrorResponse {
    return new HttpErrorResponse({ status: 400, error: { title: 'Hibás adatok.', errors } });
  }

  it('megtalálja a gyakorló szerver hibáját', () => {
    expect(fieldError(reject({ name: 'Foglalt.' }), 'name')).toBe('Foglalt.');
  });

  it('megtalálja az ASP.NET Core hibáját', () => {
    expect(fieldError(reject({ Name: ['Foglalt.', 'Rövid.'] }), 'name')).toBe('Foglalt.');
  });

  it('más mező hibájára nem felel', () => {
    expect(fieldError(reject({ Deposit: ['Negatív.'] }), 'name')).toBeUndefined();
    expect(fieldError(reject(undefined), 'name')).toBeUndefined();
  });
});
