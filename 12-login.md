# 12. Belépés

A kamrában most bárki felvehet és törölhet tárgyat. Ez a gondnok dolga lenne. Ebben a fejezetben az alkalmazás megtanulja, ki ül a képernyő előtt, és mit szabad neki.

A belépésnek két fele van. A **szerver** dönti el, mi szabad. Az Angular dolga annyi, hogy elkérje a jelszót, minden kéréshez hozzátegye, ki küldi, és ne mutasson olyan gombot, amely úgysem működne.

![Hibás jelszó a belépő oldalon](img/ch12.png)

**Ismétlés, ha kell:**

- fejlécek a HTTP-kérésben: [Authorization header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Authorization) (MDN)
- `sessionStorage`: [Window: sessionStorage property](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) (MDN)
- ebből a jegyzetből: service és `effect` ([5. fejezet](05-services.md)), útvonalak ([6. fejezet](06-routing.md)), űrlap ([9. fejezet](09-forms.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **hitelesítés** (authentication) | Ki vagy? |
| **jogosultság** (authorization) | Mit szabad neked? |
| **token** | Véletlenszerű szöveg, amelyet belépéskor kapsz a szervertől. Aki felmutatja, azt a szerver téged lát benne. |
| **interceptor** | Függvény, amelyen minden HTTP-kérés átmegy, mielőtt elindul. |
| **útvonalőr** (route guard) | Függvény, amely eldönti, megnyílhat-e egy oldal. |

## 12.1. A szerver szigorúbb lesz

A gyakorló szerver ezt már tudja, csak be kell kapcsolni. A `package.json` `"scripts"` részébe vedd fel:

```json
"server": "node server/server.mjs --auth",
```

Mostantól így indul: `npm run server`. (Ha a `server.mjs` korábbi példányodban nincs `--auth`, másold be újra a [friss fájlt](server/server.mjs).) Két felhasználó van benne:

| Név | Jelszó | Szerepkör | Mit tehet? |
|---|---|---|---|
| `gondnok` | `kamra123` | `caretaker` | mindent |
| `lakó` | `lakas123` | `member` | kölcsönöz és visszahoz |

Nézelődni és kölcsönözni belépés nélkül is lehet. Próbálj felvenni egy új tárgyat: „Ehhez be kell lépned.” Az üzenet a szervertől jön, a 8. fejezet hibakezelése írja ki. A terminálban ott a `-> 401`.

| Kód | Jelentése | Mit kezdjen vele a felhasználó? |
|---|---|---|
| `401` Unauthorized | Nem tudom, ki vagy. | Lépjen be. |
| `403` Forbidden | Tudom, ki vagy, de ezt neked nem szabad. | A belépés nem segít, más jog kell. |

![A token útja a belépéstől a kérésig](img/token.svg)

## 12.2. Ki van bent? Az `AuthStore`

A bejelentkezett felhasználóra a menünek, az adatlapnak, az útvonalaknak és minden kérésnek szüksége van. Ez közös állapot, tehát service. Hozd létre az `src/app/auth-store.ts` fájlt:

```ts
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
```

Az első a belépett felhasználó, ahogy a szerver visszaküldi, a második az, amit az űrlap elküld. A tároló maga:

```ts
@Service()
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<User | null>(loadUser());

  readonly user = this.currentUser.asReadonly();
  readonly isCaretaker = computed(() => this.user()?.role === 'caretaker');

  constructor() {
    effect(() => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.user()));
    });
  }

  async logIn(credentials: Credentials): Promise<void> {
    this.currentUser.set(await firstValueFrom(this.http.post<User>('/api/login', credentials)));
  }

  logOut(): void {
    this.currentUser.set(null);
  }
}
```

A fájl végére kerül a függvény, amely frissítés után visszahozza a felhasználót:

```ts
function loadUser(): User | null {
  const saved = sessionStorage.getItem(STORAGE_KEY);

  return saved === null ? null : (JSON.parse(saved) as User | null);
}
```

Három dolog érdemel figyelmet:

- A felhasználót kívülről csak olvasni lehet. A **`asReadonly()`** olyan signalt ad, amelynek nincs `set` metódusa. Belépni csak a `logIn`-nal lehet.
- A `logIn` nem kapja el a hibát. Az űrlap fogja, mert ő tudja kiírni.
- A `sessionStorage` a lap frissítését túléli, a böngészőlap bezárását nem. Közös gépen ez a biztonságosabb választás a `localStorage` helyett.

## 12.3. Minden kérés vigye a tokent

A szerver a kérés `Authorization` fejlécében várja a tokent. Beírhatnánk az `ItemStore` minden metódusába, de egyszer biztosan kimaradna. Az **interceptor** egy helyen megoldja. Az `src/app/auth-interceptor.ts`:

```ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { AuthStore } from './auth-store';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthStore);
  const user = auth.user();
  const isApiCall = request.url.startsWith('/api/') && request.url !== '/api/login';

  if (user === null || !isApiCall) {
    return next(request);
  }

  const signedRequest = request.clone({
    setHeaders: { Authorization: `Bearer ${user.token}` },
  });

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
```

Az interceptor megkapja a kérést és a `next` függvényt, amely továbbküldi.

- A kérés nem módosítható, ezért a `clone` készít belőle egy másolatot a plusz fejléccel.
- A `startsWith('/api/')` nem dísz. Ha az alkalmazás egyszer egy másik cég szerverétől is kér valamit, neki **nem** szabad megkapnia a tokent.
- A `/api/login` kivétel. Ott a `401` azt jelenti, hogy rossz a jelszó, nem azt, hogy lejárt a token. Kivétel nélkül egy belépett felhasználó elveszítené a saját belépését, ha egy másik név jelszavát elgépeli.
- A válasz `Observable`. A **`pipe`** műveleteket fűz hozzá, a **`tap`** pedig belenéz abba, ami áthalad, de nem változtat rajta. Itt azt figyeli, jött-e `401`. Ilyenkor a token lejárt vagy a szerver újraindult, tehát hiába hisszük magunkat bent, kiléptetjük a felhasználót. A hiba ettől még megy tovább ahhoz, aki a kérést küldte.

Az `app.config.ts`-ben kell bejelenteni:

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './auth-interceptor';
```

```ts
provideHttpClient(withInterceptors([authInterceptor])),
```

A `HttpClient` eddig e sor nélkül is működött. Akkor kell kiírni, ha beállítanál rajta valamit. Az interceptor a `httpResource` kéréseire is érvényes.

## 12.4. A belépő oldal

```text
ng g c login-form
```

A `login-form.ts` szerkezete ismerős a 9. fejezetből:

```ts
import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { AuthStore, Credentials } from '../auth-store';
import { describeError } from '../describe-error';
import { FieldErrors } from '../field-errors/field-errors';

@Component({
  imports: [FieldErrors, FormField, FormRoot],
  selector: 'app-login-form',
  styleUrl: './login-form.css',
  templateUrl: './login-form.html',
})
export class LoginForm {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();

  protected readonly user = this.auth.user;
  protected readonly message = signal<string | null>(null);

  private readonly model = signal<Credentials>({ userName: '', password: '' });
```

A `user` és a `returnUrl` szerepe a 12.6. részben derül ki. Az űrlap két szabályból és a küldésből áll. Mezőhibát a szerver itt nem küld, ezért az `action` csak az általános üzenetet kezeli:

```ts
  protected readonly loginForm = form(
    this.model,
    (path) => {
      required(path.userName, { message: 'Add meg a felhasználóneved.' });
      required(path.password, { message: 'Add meg a jelszavad.' });
    },
    {
      submission: {
        action: async () => {
          this.message.set(null);

          try {
            await this.auth.logIn(this.model());
            await this.router.navigateByUrl(this.returnUrl() ?? '/');
          } catch (error) {
            this.message.set(describeError(error));
          }
        },
      },
    },
  );
}
```

A `login-form.html`:

```html
<h1>Belépés</h1>

@if (user(); as user) {
  <p>
    {{ user.userName }} néven már beléptél, de ehhez az oldalhoz gondnoki jog kell. Lépj be más
    névvel, vagy menj vissza a listához.
  </p>
}

<form [formRoot]="loginForm" class="col-md-6 col-lg-4">
  <div class="mb-3">
    <label class="form-label" for="user-name">Felhasználónév</label>
    <input
      id="user-name"
      type="text"
      autocomplete="username"
      class="form-control"
      [formField]="loginForm.userName"
    />
    <app-field-errors [field]="loginForm.userName" />
  </div>
```

A jelszó mezője ugyanilyen, `password` típussal:

```html
<div class="mb-3">
  <label class="form-label" for="password">Jelszó</label>
  <input
    id="password"
    type="password"
    autocomplete="current-password"
    class="form-control"
    [formField]="loginForm.password"
  />
  <app-field-errors [field]="loginForm.password" />
</div>
```

Alatta az üzenet és a gomb:

```html
  @if (message(); as text) {
    <div class="alert alert-warning" role="alert">{{ text }}</div>
  }

  <button type="submit" class="btn btn-primary" [disabled]="loginForm().submitting()">
    Belépek
  </button>
</form>
```

- Az `autocomplete` értékeiből tudja a böngésző és a jelszókezelő, mit kell kitölteni.
- A hibaüzenet nem árulja el, a név vagy a jelszó volt-e rossz: „Hibás felhasználónév vagy jelszó.” Ez szándékos. Különben ki lehetne próbálgatni, kinek van itt fiókja.

Az `app.routes.ts`-be, az `items/:id` alá:

```ts
{ path: 'login', component: LoginForm, title: 'Belépés – Kölcsönkamra' },
```

## 12.5. Mindenki azt lássa, amit használhat

A `navbar.ts`:

```ts
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthStore } from '../auth-store';
import { ItemStore } from '../item-store';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly router = inject(Router);

  protected readonly auth = inject(AuthStore);
  protected readonly store = inject(ItemStore);

  protected async logOut(): Promise<void> {
    this.auth.logOut();
    await this.router.navigateByUrl('/');
  }
}
```

A `navbar.html`-ben az **Új tárgy** menüpont feltételhez kötve:

```html
@if (auth.isCaretaker()) {
  <li class="nav-item">
    <a
      class="nav-link text-reset"
      routerLink="/items/new"
      routerLinkActive="active"
      ariaCurrentWhenActive="page"
    >
      Új tárgy
    </a>
  </li>
}
```

A számláló alá, a záró `</div>` elé pedig a belépés vagy a kilépés:

```html
@if (auth.user(); as user) {
  <button type="button" class="btn btn-sm btn-outline-light ms-3" (click)="logOut()">
    Kilépés ({{ user.userName }})
  </button>
} @else {
  <a class="btn btn-sm btn-outline-light ms-3" routerLink="/login">Belépés</a>
}
```

Az adatlapon a **Törlés** gomb is csak a gondnoké. Az `item-detail.ts`-be:

```ts
import { AuthStore } from '../auth-store';
```

```ts
protected readonly auth = inject(AuthStore);
```

Az `item-detail.html`-ben a gomb köré:

```html
@if (auth.isCaretaker()) {
  <button
    type="button"
    class="btn btn-outline-danger"
    [disabled]="busy()"
    (click)="remove(item)"
  >
    Törlés
  </button>
}
```

Próbáld ki mindkét felhasználóval. Belépéskor a menü magától bővül, semmit sem kellett frissíteni: az `isCaretaker` ugyanolyan signal, mint a többi.

## 12.6. Őr az útvonalon

A menüpont eltűnt, de az `/items/new` cím begépelve ma is megnyílik. A lakó kitölti az űrlapot, elküldi, és csak akkor derül ki, hogy hiába. Az **útvonalőr** még a megnyitás előtt dönt. Az `src/app/caretaker-guard.ts`:

```ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth-store';

export const caretakerGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  return (
    auth.isCaretaker() ||
    router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};
```

Az őr `true` értéket ad, ha mehet, vagy egy másik címet, ha oda kell irányítani. A `state.url` az eredeti cél, ezt a belépő oldal címébe tesszük: `/login?returnUrl=%2Fitems%2Fnew`. A `LoginForm` `returnUrl` bemenete innen kapja az értékét, ahogy a 6. fejezetben az `id` is a címből jött. Belépés után a felhasználó oda kerül, ahová indult.

Az `app.routes.ts`-ben az útvonal kap egy sort:

```ts
{
  path: 'items/new',
  component: ItemForm,
  canActivate: [caretakerGuard],
  title: 'Új tárgy – Kölcsönkamra',
},
```

## 12.7. Ez nem védelem

Lépj be lakóként, és nyisd meg a gofrisütő adatlapját. Nincs **Törlés** gomb. Most a fejlesztői eszközök **Application** fülén keresd meg a **Session storage** alatt a `share-shed-user` bejegyzést, írd át benne a `member` szót `caretaker`-re, és frissítsd az oldalt.

A gomb ott van. Kattints rá: „Ezt csak a gondnok teheti meg.”

Ami a böngészőben fut, azt a felhasználó átírhatja. A gomb elrejtése, az őr, az űrlap szabályai mind **kényelmi** eszközök: megkímélik a tisztességes felhasználót egy hibaüzenettől. Védeni csak a szerver tud. Ha egy API-t írsz, minden végpontján ott kell ellenőrizni a jogot, mintha az Angular-alkalmazás nem is létezne.

> **Hol a legjobb helye a tokennek?**
>
> A `sessionStorage` tartalmát az oldalon futó bármelyik kód kiolvassa. Ha egy támadónak sikerül saját kódot becsempésznie (*XSS*), elviheti a tokent. Az Angular sokat segít: amit a `{{ }}` ír ki, az mindig szöveg, sosem futó kód. Éles rendszerben mégis gyakran inkább `HttpOnly` sütiben utazik a belépés, azt a JavaScript nem látja. Ezt a szervernek kell beállítania, és másik támadás (*CSRF*) ellen kell mellé védelem. Gyakorláshoz a mostani megoldás megfelel, banki alkalmazáshoz nem.

> **Titok az Angular-kódban?**
>
> Olyan nincs. Az `ng build` eredményét bárki letölti és elolvassa. API-kulcs, jelszó, adatbáziscím sosem kerülhet bele. Ha egy külső szolgáltatáshoz titkos kulcs kell, a te szervered hívja meg, és az Angular a te szerveredet kérdezi.

## 12.8. A tesztek is belépnek

A meglévő e2e tesztek közül több elbukik: névtelenül már nem lehet tárgyat felvenni. A `playwright.config.ts`-ben az első szerver parancsa legyen `npm run server`, és készüljön egy segédfájl, `e2e/log-in.ts`:

```ts
import { APIRequestContext, expect, Page } from '@playwright/test';

export const CARETAKER = { userName: 'gondnok', password: 'kamra123' };
export const MEMBER = { userName: 'lakó', password: 'lakas123' };

export async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post('/api/login', { data: CARETAKER });
  const { token } = await response.json();

  return token;
}

export async function logIn(page: Page, user = CARETAKER): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Felhasználónév').fill(user.userName);
  await page.getByLabel('Jelszó').fill(user.password);
  await page.getByRole('button', { name: 'Belépek' }).click();
  await expect(page.getByRole('button', { name: 'Kilépés' })).toBeVisible();
}
```

A `create-item.ts` a kéréséhez tokent is küld:

```ts
import { getToken } from './log-in';
```

```ts
const response = await request.post('/api/items', {
  headers: { Authorization: `Bearer ${await getToken(request)}` },
  data: { name, description: 'Tesztadat', category: 'leisure', deposit: 1000 },
});
```

Az `item-form.spec.ts` `beforeEach` blokkjában pedig a `page.goto('/')` helyére `logIn(page)` kerül:

```ts
test.beforeEach(async ({ page }) => {
  await logIn(page);
  await page.getByRole('link', { name: 'Új tárgy' }).click();
  // Az űrlap akkor kész, amikor a kezdőértéke is látszik.
  await expect(page.getByLabel('Kaució (Ft)')).toHaveValue('2000');
});
```

A belépés saját tesztjei, `e2e/login.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { CARETAKER, logIn, MEMBER } from './log-in';

test('belépés után oda kerül, ahová indult', async ({ page }) => {
  await page.goto('/items/new');
  await expect(page.getByRole('heading', { name: 'Belépés' })).toBeVisible();

  await page.getByLabel('Felhasználónév').fill(CARETAKER.userName);
  await page.getByLabel('Jelszó').fill(CARETAKER.password);
  await page.getByRole('button', { name: 'Belépek' }).click();

  await expect(page).toHaveURL('/items/new');
});

test('hibás jelszónál üzenetet kap', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Felhasználónév').fill('gondnok');
  await page.getByLabel('Jelszó').fill('rossz');
  await page.getByRole('button', { name: 'Belépek' }).click();

  await expect(page.getByRole('alert')).toContainText('Hibás felhasználónév vagy jelszó.');
});

test('a lakó nem lát gondnoki műveleteket', async ({ page }) => {
  await logIn(page, MEMBER);
  await expect(page.getByRole('link', { name: 'Új tárgy' })).toBeHidden();

  await page.getByRole('link', { name: 'Gofrisütő' }).click();
  await expect(page.getByRole('button', { name: 'Kölcsönveszem' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Törlés' })).toBeHidden();
});
```

Az interceptort egységteszttel érdemes megfogni, mert ott látszik a fejléc. Az `auth-interceptor.spec.ts`:

```ts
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
```

A `provideHttpClientTesting()` a `provideHttpClient(…)` **után** áll. Fordított sorrendben az igazi hálózat maradna bekötve. A `logIn` segédfüggvény a hamis szerverrel lépteti be a gondnokot.

Belépés nélkül nincs fejléc, belépés után mindig van:

```ts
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
```

A `401` két jelentése a két legfontosabb eset. Lejárt tokennél ki kell léptetni a felhasználót, elgépelt jelszónál nem szabad:

```ts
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
```

**A fejezet kész kódja:** [`samples/ch12`](samples/ch12), a szerverrel együtt. Két terminál kell hozzá: `npm run server` és `npm start`.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Kilépve megnyitod az `/items/new` címet. | A belépő oldal jön, a címben ott a `returnUrl`. |
| Belépsz gondnokként. | Az űrlapra kerülsz, a menüben megjelent az **Új tárgy**. |
| Frissítesz. | Bent maradsz. |
| Belépsz lakóként, és megnyitod az `/items/new` címet. | „lakó néven már beléptél, de ehhez az oldalhoz gondnoki jog kell.” |
| Gondnokként kitöltöd az űrlapot, újraindítod a szervert, és elküldöd. | „Ehhez be kell lépned.”, a fejlécben megint **Belépés**. |
| Lakóként megnyitod a belépő oldalt, és elgépeled a gondnok jelszavát. | „Hibás felhasználónév vagy jelszó.”, de lakóként bent maradsz. |
| `ng test`, `npm run e2e` | 19 és 9 zöld teszt. |

## Összefoglalás

- Hitelesítés: ki vagy. Jogosultság: mit szabad. `401` az elsőre, `403` a másodikra.
- A token közös állapot, egy service őrzi. Az interceptor teszi rá minden kérésre.
- Az útvonalőr megkíméli a felhasználót a hiábavaló úttól, és visszaviszi oda, ahová indult.
- A böngészőben semmi sem védelem. A szerver minden kérésnél ellenőriz.
- Titok nem kerülhet az Angular-kódba.

**Döntsd el:** a szerver, az Angular vagy mindkettő dolga?

1. a **Törlés** gomb elrejtése a lakó elől
2. a törlés megakadályozása, ha lakó küldi
3. a jelszó összevetése az eltárolttal
4. annak jelzése, hogy a jelszó mező üres

**Gyakorló feladatok**

1. Az 5. ellenőrző lépésnél a beírt adatok a **Belépés** hivatkozásra kattintva elvesznek. Hogyan őriznéd meg őket? Hol lenne jó helyük?
2. A gondnok lássa minden kártyán a törlés gombot is. Az `ItemCard` maga kérje el az `AuthStore`-t, vagy kapjon egy bemenetet? Melyiket könnyebb tesztelni?
3. Írj `loginGuard` őrt, amely bármelyik belépett felhasználót átengedi, és védd vele a kölcsönzéseim oldalt (`/my-loans`), amely egyelőre üres.
4. Írj egységtesztet a `caretakerGuard`-hoz. Segít a `TestBed.runInInjectionContext`.

**Megoldás a „Döntsd el” részhez:** 1. Angular, 2. szerver, 3. szerver, 4. mindkettő, de a felhasználó az Angulartól tudja meg.

**Továbbolvasás:** [Interceptors](https://angular.dev/guide/http/interceptors), [Control route access with guards](https://angular.dev/guide/routing/route-guards), [Security](https://angular.dev/best-practices/security) (angular.dev), [Using HTTP cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies) (MDN)
