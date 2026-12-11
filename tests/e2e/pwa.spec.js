import { test, expect } from '@playwright/test';
test('la PWA compilada instala su caché y permite recargar páginas sin conexión', async ({ page, context }, info) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => { if (request.url().includes('/assets/')) errors.push(`${request.url()}: ${request.failure()?.errorText}`); });
  await page.goto('http://127.0.0.1:4175/');
  await expect(page.getByRole('heading', { name: /Encontrá eso/ })).toBeVisible();
  await page.evaluate(async () => { const registration = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })); return registration.active?.state; });
  await context.setOffline(true);
  await page.goto('http://127.0.0.1:4175/guias');
  await expect(page.getByRole('heading', { name: 'Guías de compra para elegir mejor' })).toBeVisible().catch(async error => { console.log('Offline diagnostics:', errors, await page.evaluate(async () => { const names = await caches.keys(); return Promise.all(names.map(async name => ({ name, urls: (await (await caches.open(name)).keys()).map(request => request.url) }))); })); throw error; });
  await expect(page.locator('#connection')).toContainText('sin conexión');
  await page.goto('http://127.0.0.1:4175/producto/redmi-buds-6-play');
  await expect(page.getByRole('heading', { name: 'Redmi Buds 6 Play', exact: true })).toBeVisible();
  await page.screenshot({ path: `.local/offline-${info.project.name}.png`, fullPage: true });
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.display).toBe('standalone'); expect(manifest.icons.some(icon => icon.sizes === '512x512')).toBe(true);
  expect(manifest.name).toBe('Radar de Compras Online');
  expect(manifest.short_name).toBe('Radar de Compras Online');
  await context.setOffline(false);
});


