import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, filterProducts, validateProduct, validateArticle, slugify } from '../src/model.js';
import { seedProducts, seedArticles } from '../src/seed.js';
import { e, prose } from '../src/ui.js';
test('las fichas y artículos de ejemplo respetan el esquema', () => { for (const p of seedProducts) assert.equal(validateProduct(p), ''); for (const a of seedArticles) assert.equal(validateArticle(a), ''); });
test('busca sin tildes y filtra categoría, ofertas y borradores', () => {
  const products = [...seedProducts, { ...seedProducts[0], id: 'borrador', published: false }];
  assert.equal(filterProducts(products, { search: 'camara' })[0].id, 'tapo-c200');
  assert.equal(filterProducts(products, { category: 'herramientas' }).length, 0);
  assert.equal(filterProducts(products, { category: 'tecnologia', offers: true }).length, 1);
  assert.equal(filterProducts(products).length, 2);
});
test('ordena precios sin tratar los no informados como cero', () => {
  const products = [seedProducts[0], { ...seedProducts[1], price: 500 }, { ...seedProducts[0], id: 'otro', price: 200 }];
  assert.deepEqual(filterProducts(products, { sort: 'price-asc' }).map(p => p.price), [200, 500, null]);
  assert.deepEqual(filterProducts(products, { sort: 'price-desc' }).map(p => p.price), [500, 200, null]);
});
test('rechaza URLs ejecutables, credenciales y dominios que imitan Mercado Libre', () => {
  for (const value of ['javascript:alert(1)', 'http://mercadolibre.com.ar/a', 'https://mercadolibre.com.ar.evil.test/a', 'https://mercadolibre.com.ar@evil.test/a', 'https://evil.test/?url=mercadolibre.com.ar']) assert.equal(safeUrl(value, 'market'), '');
  assert.ok(safeUrl('https://mercadolibre.com/sec/abc', 'market'));
  assert.ok(safeUrl('https://meli.la/abc', 'market'));
  assert.equal(safeUrl('/images/redmi-buds.svg', 'image'), '/images/redmi-buds.svg');
  assert.equal(safeUrl('//evil.test/image.svg', 'image'), '');
});
test('impide precios inventados en ejemplos y exige fecha para precios reales', () => {
  const p = seedProducts[0];
  assert.ok(validateProduct({ ...p, price: 100 }));
  assert.ok(validateProduct({ ...p, affiliate: true }));
  assert.ok(validateProduct({ ...p, example: false, price: 100, checkedAt: 0 }));
  assert.ok(validateProduct({ ...p, example: false, price: -1 }));
  assert.ok(validateProduct({ ...p, example: false, price: 100, checkedAt: Date.now(), previousPrice: 80 }));
  assert.equal(validateProduct({ ...p, example: false, price: 100, checkedAt: Date.now(), previousPrice: 120 }), '');
});
test('el texto editorial se escapa y no ejecuta HTML', () => {
  assert.equal(e('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(prose('## Título\n<script>alert(1)</script>'), '<h2>Título</h2><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  assert.equal(slugify('Cámara de Hogar: edición 2'), 'camara-de-hogar-edicion-2');
});
