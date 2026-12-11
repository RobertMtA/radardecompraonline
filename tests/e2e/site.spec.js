import { test, expect } from '@playwright/test';
async function mockFirebase(page, role = 'signed-out') {
  await page.addInitScript(value => { window.__testRole = value; }, role);
  await page.route(/\/src\/firebase\.js(?:\?.*)?$/, route => route.fulfill({ contentType: 'text/javascript', body: `
    import { seedProducts, seedArticles } from '/src/seed.js';
    const saved = JSON.parse(localStorage.getItem('test-content') || 'null');
    const records = saved || { products: structuredClone(seedProducts), articles: structuredClone(seedArticles) };
    let user = window.__testRole === 'signed-out' ? null : { uid: 'test', email: window.__testRole === 'admin' ? 'admin@example.com' : 'other@example.com' };
    let listener;
    const persist = () => localStorage.setItem('test-content', JSON.stringify(records));
    export async function readCollection(name, admin = false) { return structuredClone(records[name].filter(r => admin || r.published)); }
    export async function catalogInitialized() { return true; }
    export async function initializeCatalog() {}
    export async function watchAuth(callback) { listener = callback; queueMicrotask(() => callback(user)); return () => { listener = null; }; }
    export async function checkAdmin() { if (window.__testRole !== 'admin') { const err = new Error('denied'); err.code = 'permission-denied'; throw err; } return true; }
    export async function login() { user = { uid: 'test', email: 'admin@example.com' }; window.__testRole = 'admin'; listener?.(user); }
    export async function logout() { user = null; listener?.(null); }
    export async function saveDocument(name, value) { const index = records[name].findIndex(r => r.id === value.id); if (index < 0) records[name].push(value); else records[name][index] = value; persist(); }
    export async function removeDocument(name, id) { records[name] = records[name].filter(r => r.id !== id); persist(); }
    export async function seedMissing() { return 0; }
  ` }));
}

test('SEO: metadatos únicos, canónicas, datos reales y exclusión del panel', async ({ page, request }) => {
  await mockFirebase(page);
  const routes = ['/', '/catalogo', '/ofertas', '/resenas', '/guias', '/transparencia', '/privacidad', '/categoria/tecnologia', '/categoria/hogar-y-cocina', '/categoria/herramientas', '/categoria/mascotas', '/categoria/belleza', '/producto/redmi-buds-6-play', '/producto/tapo-c200', '/articulo/tapo-c200-camara-interior', '/articulo/comprar-mejor-en-mercado-libre'];
  const titles = new Set(), descriptions = new Set();
  for (const path of routes) {
    await page.goto(path);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://radardecompraonline.com${path}`);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'index, follow');
    const title = await page.title();
    const description = await page.locator('meta[name=description]').getAttribute('content');
    expect(titles.has(title), path).toBe(false); titles.add(title);
    expect(descriptions.has(description), path).toBe(false); descriptions.add(description);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute('content', description);
    await expect(page.locator('meta[name=keywords]')).toHaveCount(0);
    const structured = await page.locator('script[type="application/ld+json"]').textContent();
    expect(structured).not.toMatch(/aggregateRating|reviewRating|availability|priceCurrency/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const path of ['/admin', '/buscar?q=camara', '/no-existe']) {
    await page.goto(path);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
  }
  await page.goto('/catalogo?categoria=tecnologia&orden=recent');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://radardecompraonline.com/categoria/tecnologia');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).not.toMatch(/\/admin|\/buscar|web\.app/);
  expect(sitemap).toContain('https://radardecompraonline.com/producto/');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: https://radardecompraonline.com/sitemap.xml');
  const raw = await (await request.get('/producto/redmi-buds-6-play')).text();
  expect(raw).not.toContain('rel="canonical"');
});
test('Home, catálogo, búsqueda, fichas y artículos funcionan sin desbordes', async ({ page }, info) => {
  await mockFirebase(page);
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/'); await expect(page.getByRole('heading', { name: /Encontrá eso/ })).toBeVisible();
  await expect(page).toHaveTitle(/Radar de Compras Online/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://radardecompraonline.com/');
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Radar de Compras Online');
  for (const brand of await page.locator('.brand').all()) {
    await expect(brand).toHaveText(/Radar de\s*Compras Online/);
    expect(await brand.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  }
  await expect(page.locator('footer')).toContainText('Sobre Radar de Compras Online');
  await expect(page.getByRole('link', { name: 'Hogar y cocina Explorar' })).toBeVisible();
  await page.screenshot({ path: `.local/home-${info.project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#global-query').fill('camara'); await page.locator('#global-search button').click();
  await expect(page.getByRole('heading', { name: 'Cámara Tapo C200', exact: true })).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.locator('.product-link').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cámara Tapo C200' })).toBeVisible();
  const market = page.getByRole('link', { name: 'Buscar en Mercado Libre' });
  await expect(market).toHaveAttribute('href', /listado\.mercadolibre\.com\.ar/); await expect(market).toHaveAttribute('rel', /sponsored/);
  await page.goto('/articulo/tapo-c200-camara-interior');
  await expect(page.getByRole('heading', { name: 'Privacidad desde el primer día' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('las cinco categorías, ofertas y páginas editoriales tienen estados correctos', async ({ page }) => {
  await mockFirebase(page);
  for (const id of ['tecnologia', 'hogar-y-cocina', 'herramientas', 'mascotas', 'belleza']) { await page.goto(`/categoria/${id}`); await expect(page.locator('.catalog-sidebar a.selected')).toBeVisible(); }
  await expect(page.getByRole('heading', { name: 'Todavía no hay productos por acá' })).toBeVisible();
  await page.goto('/ofertas'); await expect(page.locator('.product-card')).toHaveCount(2); await expect(page.getByText('Las selecciones marcadas como ejemplo', { exact: false })).toBeVisible();
  await page.goto('/resenas'); await expect(page.locator('.article-card')).toHaveCount(2);
  await page.goto('/guias'); await expect(page.locator('.article-card')).toHaveCount(1);
  await page.goto('/no-existe'); await expect(page.getByRole('heading', { name: 'No encontramos esta página.' })).toBeVisible();
});
test('el panel exige sesión y rechaza una cuenta no autorizada', async ({ page }) => {
  await mockFirebase(page); await page.goto('/admin'); await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible(); await expect(page.locator('#editor-form')).toHaveCount(0);
  await page.unrouteAll(); await mockFirebase(page, 'other'); await page.goto('/admin'); await expect(page.getByRole('heading', { name: 'Esta cuenta no tiene acceso' })).toBeVisible(); await expect(page.locator('#new-record')).toHaveCount(0);
});
test('administrador edita productos, crea borradores y administra artículos', async ({ page }, info) => {
  await mockFirebase(page, 'admin'); await page.goto('/admin');
  await expect(page.locator('#new-record')).toBeVisible();
  await page.locator('[data-edit="redmi-buds-6-play"]').click(); await page.locator('[name=title]').fill('Redmi Buds 6 Play editados'); await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('.admin-record').filter({ hasText: 'Redmi Buds 6 Play editados' })).toBeVisible();
  await page.locator('#new-record').click(); await page.locator('[name=title]').fill('Producto borrador'); await page.locator('[name=excerpt]').fill('Un resumen de producto para el borrador privado.'); await page.locator('textarea[name=description]').fill('Una descripción detallada para verificar el borrador privado.'); await page.locator('[name=url]').fill('https://www.mercadolibre.com.ar/'); await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('.admin-record').filter({ hasText: 'Producto borrador' })).toContainText('Borrador');
  await page.screenshot({ path: `.local/admin-${info.project.name}.png`, fullPage: true });
  await page.locator('[data-tab=articles]').click(); await page.locator('[data-edit="comprar-mejor-en-mercado-libre"]').click(); await expect(page.locator('[name=body]')).toHaveValue(/Compará el modelo exacto/);
  await page.locator('[name=title]').fill('Guía de compra editada'); await page.getByRole('button', { name: 'Guardar cambios' }).click(); await expect(page.locator('.admin-record').filter({ hasText: 'Guía de compra editada' })).toBeVisible();
  await page.goto('/catalogo'); await expect(page.locator('.product-card').filter({ hasText: 'Producto borrador' })).toHaveCount(0); await expect(page.locator('.product-card').filter({ hasText: 'Redmi Buds 6 Play editados' })).toBeVisible();
  await page.goto('/admin'); await page.locator('[data-edit="producto-borrador"]').click(); page.once('dialog', dialog => dialog.accept()); await page.locator('#delete-record').click(); await expect(page.locator('[data-edit="producto-borrador"]')).toHaveCount(0);
});

