import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  reporter: 'html',
  use: {
    // A kiadott változatot vizsgálja: az alkalmazást és az API-t ugyanaz a szerver adja.
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
});
