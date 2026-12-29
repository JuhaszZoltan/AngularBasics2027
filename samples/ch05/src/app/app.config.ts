// A magyar szám- és dátumformátum betöltése.
import '@angular/common/locales/global/hu';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // A number és a date pipe innentől magyarul ír.
    { provide: LOCALE_ID, useValue: 'hu' },
  ],
};
