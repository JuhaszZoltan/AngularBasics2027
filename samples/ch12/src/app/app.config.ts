// A magyar szám- és dátumformátum betöltése.
import '@angular/common/locales/global/hu';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Minden kérés átmegy az interceptoron, az teszi rá a tokent.
    provideHttpClient(withInterceptors([authInterceptor])),
    // Az útvonal paramétere (:id) a komponens azonos nevű inputjába kerül.
    provideRouter(routes, withComponentInputBinding()),
    // Piros keret minden hibás mezőre, de csak azután, hogy a felhasználó már járt benne.
    provideSignalFormsConfig({
      classes: {
        'is-invalid': (formField) => formField.state().touched() && formField.state().invalid(),
      },
    }),
    // A number és a date pipe innentől magyarul ír.
    { provide: LOCALE_ID, useValue: 'hu' },
  ],
};
