import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
  },
  // A teszt maga indítja el a szervert és az Angulart, ha még nem futnak.
  webServer: [
    {
      command: 'node server/server.mjs',
      url: 'http://localhost:3000/api/items',
      reuseExistingServer: true,
    },
    {
      command: 'npm start',
      url: 'http://localhost:4200',
      reuseExistingServer: true,
    },
  ],
});
