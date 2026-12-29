import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { authInterceptor } from './auth-interceptor';
import { AuthStore } from './auth-store';

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let auth: AuthStore;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        // Mindig a provideHttpClient után, különben az igazi hálózat maradna bekötve.
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
  });

  async function logIn() {
    const login = auth.logIn({ userName: 'gondnok', password: 'titok' });
    server.expectOne('/api/login').flush({ token: 'abc', userName: 'gondnok', role: 'caretaker' });
    await login;
  }

  it('belépés nélkül nem küld tokent', () => {
    http.get('/api/items').subscribe();

    expect(server.expectOne('/api/items').request.headers.has('Authorization')).toBe(false);
  });

  it('belépés után mindig küldi a tokent', async () => {
    await logIn();

    http.get('/api/items').subscribe();

    const headers = server.expectOne('/api/items').request.headers;
    expect(headers.get('Authorization')).toBe('Bearer abc');
  });

  it('lejárt tokennél kilépteti a felhasználót', async () => {
    await logIn();

    http.get('/api/items').subscribe({ error: () => undefined });
    server.expectOne('/api/items').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.user()).toBeNull();
  });

  it('elgépelt jelszó nem lépteti ki azt, aki már bent van', async () => {
    await logIn();

    const secondLogin = auth.logIn({ userName: 'gondnok', password: 'elgépelt' });
    server.expectOne('/api/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(secondLogin).rejects.toThrow();
    expect(auth.user()?.userName).toBe('gondnok');
  });
});
