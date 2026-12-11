import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { money } from '../src/ui.js';
const origin = 'https://radardecompraonline.com';
const articles = JSON.parse(readFileSync('.local/editorial-new-reviews.json', 'utf8'));
const inventory = JSON.parse(readFileSync('.local/editorial-inventory.json', 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto(origin + '/resenas');
    for (const a of articles) {
      const card = page.locator('.article-card').filter({ has: page.locator(`h3 a[href="/articulo/${a.id}"]`) });
      await expect(card).toHaveCount(1, { timeout: 20000 });
      await expect(card.locator('h3')).toHaveText(a.title);
    }
    for (const a of articles) {
      const p = inventory.products.find(p => p.id === a.productId);
      await page.goto(origin + '/articulo/' + a.id);
      await expect(page.locator('.article-detail h1')).toHaveText(a.title, { timeout: 20000 });
      await expect(page.locator('.article-cover img')).toHaveAttribute('src', p.image);
      await expect(page.locator('.article-cover img')).toHaveJSProperty('naturalWidth', await page.locator('.article-cover img').evaluate(img => img.complete ? img.naturalWidth : new Promise(resolve => img.addEventListener('load', () => resolve(img.naturalWidth), { once: true }))));
      assert.ok(await page.locator('.article-cover img').evaluate(img => img.naturalWidth > 0), 'Imagen no cargada: ' + a.id);
      const prose = await page.locator('.article-detail .prose').innerText();
      assert.ok(prose.includes('No probamos físicamente'));
      await expect(page.locator('.article-detail .prose a')).toHaveAttribute('href', a.source);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `${origin}/articulo/${a.id}`);
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'index, follow');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: `.local/review-${a.id}-${width}.png`, fullPage: true });
      await page.goto(origin + '/producto/' + p.id);
      await expect(page.locator('.detail-copy h1')).toHaveText(p.title, { timeout: 20000 });
      await expect(page.locator('.market-button')).toHaveAttribute('href', p.url);
      await expect(page.locator('.detail-price strong')).toHaveText(money(p.price));
      await expect(page.locator(`.article-card h3 a[href="/articulo/${a.id}"]`)).toHaveCount(1);
      results.push({ width, article: a.id, listedOnce: true, imageLoaded: true, productPriceAndAffiliateUnchanged: true });
      console.log(`OK ${width}px: ${a.id}; listado, ficha, fuente, imagen y enlace comercial.`);
    }
    await context.close();
  }
  writeFileSync('.local/editorial-site-verification.json', JSON.stringify(results, null, 2));
} finally { await browser.close(); }
