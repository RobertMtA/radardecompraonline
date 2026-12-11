import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const origin = 'https://radardecompraonline.com';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(origin);
    await page.locator('.hero h1').waitFor();
    assert.match(await page.title(), /Radar de Compras Online/);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), origin + '/');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.local/live-footer-${width}.png` });
    assert.ok(!/compra\s?radar/i.test(await page.locator('body').innerText()));
    await page.goto(origin + '/producto/depiladora-philips-bre247-00-serie-4000');
    await page.locator('.market-button').waitFor();
    assert.ok(!/compra\s?radar/i.test(await page.locator('main').innerText()));
    assert.match(await page.locator('.market-button').getAttribute('rel'), /sponsored/);
    await page.goto(origin + '/articulo/jbl-flip-7-negro-resena');
    await page.locator('.article-detail').waitFor();
    assert.ok(!/compra\s?radar/i.test(await page.locator('main').innerText()));
    assert.ok(await page.locator('main a').evaluateAll(links => links.every(a => !a.href.startsWith('https://compraradar-20168.web.app'))));
    await page.goto(origin + '/admin');
    await page.getByRole('button', { name: 'Continuar con Google' }).waitFor();
    const manifest = await (await page.request.get(origin + '/manifest.webmanifest')).json();
    assert.equal(manifest.name, 'Radar de Compras Online');
    const sw = await (await page.request.get(origin + '/sw.js')).text();
    assert.ok(sw.includes('affiliates-v5'));
    console.log(`OK producción ${width}px: marca, SEO, catálogo real, enlaces, panel sin sesión, manifest y caché.`);
    await page.close();
  }
} finally { await browser.close(); }
