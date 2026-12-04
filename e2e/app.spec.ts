import { expect, test } from '@playwright/test';
import { mockNpm } from './mocks';

test.beforeEach(async ({ page }) => {
  // Español como punto de partida, sin pisar lo que la prueba elija después
  await page.addInitScript(
    () => localStorage.getItem('npm-radar.lang') ?? localStorage.setItem('npm-radar.lang', 'es'),
  );
});

test('una comparación sugerida muestra tarjetas, gráficas y queda en la URL', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'react · vue · svelte · solid-js' }).click();

  await expect(page.locator('app-package-card')).toHaveCount(4);
  await expect(page.locator('app-package-card').filter({ hasText: 'vue' })).toContainText('3.5.47');
  await expect(page.locator('app-line-chart path.line')).toHaveCount(4);
  await expect(page).toHaveURL(/\?p=react,vue,svelte,solid-js$/);
});

test('el enlace compartido reconstruye la comparación', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/?p=svelte,vue');
  await expect(page.locator('app-package-card h3')).toHaveText(['svelte', 'vue']);
});

test('busca con el teclado y agrega el paquete', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/');
  const box = page.getByRole('combobox', { name: 'Agregar paquete' });
  await box.fill('sol');
  await expect(page.getByRole('option')).toHaveCount(1);
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page.locator('app-package-card h3')).toHaveText(['solid-js']);
});

test('un paquete inexistente y uno sin red se explican y el segundo se reintenta', async ({
  page,
}) => {
  await mockNpm(page, { offline: ['vue'] });
  await page.goto('/?p=no-existe-xyz,vue');
  await expect(page.locator('app-package-card').first()).toContainText('No existe en npm.');
  const offline = page.locator('app-package-card').nth(1);
  await expect(offline).toContainText('No se pudo consultar npm.');

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockNpm(page);
  await offline.getByRole('button', { name: 'Reintentar' }).click();
  await expect(offline).toContainText('3.5.47');
});

test('cambia a inglés y a tema oscuro, y lo recuerda', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('What do you want to compare?');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('no deja agregar más de 4 paquetes', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/?p=react,vue,svelte,solid-js');
  await expect(page.getByRole('combobox')).toBeDisabled();
  await page.getByRole('button', { name: 'Quitar vue' }).click();
  await expect(page.getByRole('combobox')).toBeEnabled();
});

test('sin desbordamiento horizontal', async ({ page }) => {
  await mockNpm(page);
  await page.goto('/?p=react,vue,svelte,solid-js');
  await expect(page.locator('app-line-chart path.line')).toHaveCount(4);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
