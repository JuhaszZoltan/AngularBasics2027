import '@angular/common/locales/global/hu';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes, withComponentInputBinding()),
    provideSignalFormsConfig({
      classes: {
        'is-invalid': (formField) => formField.state().touched() && formField.state().invalid(),
      },
    }),
    { provide: LOCALE_ID, useValue: 'hu' },
  ],
};
