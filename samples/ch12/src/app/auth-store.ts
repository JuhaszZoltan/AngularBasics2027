import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

const STORAGE_KEY = 'share-shed-user';

export interface User {
  readonly token: string;
  readonly userName: string;
  readonly role: 'caretaker' | 'member';
}

export interface Credentials {
  readonly userName: string;
  readonly password: string;
}

@Service()
export class AuthStore {
  private readonly http = inject(HttpClient);
  // Frissítés után a sessionStorage-ból áll vissza. A lap bezárásakor elvész, közös gépen ez a
  // biztonságosabb.
  private readonly currentUser = signal<User | null>(loadUser());

  // Kívülről csak olvasható: belépni kizárólag a logIn metódussal lehet.
  readonly user = this.currentUser.asReadonly();
  // Csak a megjelenítést irányítja. A jogosultságot a szerver ellenőrzi minden kérésnél.
  readonly isCaretaker = computed(() => this.user()?.role === 'caretaker');

  constructor() {
    effect(() => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.user()));
    });
  }

  // A hibát nem kapja el, mert azt a belépő űrlap tudja kiírni.
  async logIn(credentials: Credentials): Promise<void> {
    this.currentUser.set(await firstValueFrom(this.http.post<User>('/api/login', credentials)));
  }

  logOut(): void {
    this.currentUser.set(null);
  }
}

function loadUser(): User | null {
  const saved = sessionStorage.getItem(STORAGE_KEY);

  return saved === null ? null : (JSON.parse(saved) as User | null);
}
