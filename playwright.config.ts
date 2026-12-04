import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de punta a punta contra el build de producción. La red hacia npm se simula con
 * page.route (ver e2e/mocks.ts) para que las pruebas no dependan de internet ni de los números
 * del día.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4321', trace: 'off' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'móvil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx http-server dist/npm-radar/browser -p 4321 -s --proxy http://localhost:4321?',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env['CI'],
  },
});
