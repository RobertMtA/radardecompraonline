const fs = require('node:fs');
const { isDeepStrictEqual } = require('node:util');
const base = '../.npm-cache/_npx/ba4f1959e38407b5/node_modules/firebase-tools/lib/';
const root = '/projects/compraradar-20168/databases/(default)/documents';
const decode = field => 'stringValue' in field ? field.stringValue : 'booleanValue' in field ? field.booleanValue : 'nullValue' in field ? null : 'integerValue' in field ? Number(field.integerValue) : 'doubleValue' in field ? field.doubleValue : field;
const encode = value => value === null ? { nullValue: null } : typeof value === 'string' ? { stringValue: value } : typeof value === 'boolean' ? { booleanValue: value } : Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
(async () => {
  const account = require(base + 'auth.js').getGlobalDefaultAccount();
  await require(base + 'requireAuth.js').requireAuth({ project: 'compraradar-20168', ...account });
  const client = new (require(base + 'apiv2.js').Client)({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1' });
  async function read(name) {
    const result = []; let pageToken;
    do {
      const res = await client.get(`${root}/${name}`, { queryParams: { pageSize: 200, ...(pageToken ? { pageToken } : {}) } });
      for (const doc of res.body.documents || []) result.push({ ...Object.fromEntries(Object.entries(doc.fields || {}).map(([key, value]) => [key, decode(value)])), id: doc.name.split('/').pop() });
      pageToken = res.body.nextPageToken;
    } while (pageToken);
    return result;
  }
  const products = await read('products'), articles = await read('articles');
  if (process.argv[2] === 'publish') {
    const planned = JSON.parse(fs.readFileSync('.local/editorial-new-reviews.json', 'utf8'));
    const previous = JSON.parse(fs.readFileSync('.local/editorial-inventory.json', 'utf8'));
    if (!isDeepStrictEqual(products, previous.products)) throw new Error('Los productos cambiaron desde la revisión; revisar antes de publicar.');
    for (const a of planned) {
      if (!products.some(p => p.id === a.productId && p.published)) throw new Error('Producto no publicado: ' + a.productId);
      if (articles.some(old => old.id === a.id || (old.type === 'resena' && old.productId === a.productId))) throw new Error('Ya hay una reseña: ' + a.productId);
    }
    const writes = planned.map(a => ({ update: { name: `projects/compraradar-20168/databases/(default)/documents/articles/${a.id}`, fields: Object.fromEntries(Object.entries(a).map(([key, value]) => [key, encode(value)])) }, currentDocument: { exists: false } }));
    await client.post(`${root}:commit`, { writes });
    const afterProducts = await read('products'), afterArticles = await read('articles');
    if (!isDeepStrictEqual(afterProducts, products)) throw new Error('Cambió el inventario de productos.');
    for (const old of articles) if (!isDeepStrictEqual(afterArticles.find(a => a.id === old.id), old)) throw new Error('Cambió un artículo existente: ' + old.id);
    fs.writeFileSync('.local/editorial-published.json', JSON.stringify({ publishedIds: planned.map(a => a.id), productsUnchanged: true, previousArticlesUnchanged: true }, null, 2));
    console.log('Publicados ' + planned.length + ' artículos nuevos. Productos y artículos previos sin cambios.');
  } else {
    fs.writeFileSync('.local/editorial-inventory.json', JSON.stringify({ products, articles }, null, 2));
    console.log(JSON.stringify({ products: products.map(p => ({ id: p.id, title: p.title, published: p.published, source: p.source })), articles: articles.map(a => ({ id: a.id, title: a.title, productId: a.productId, published: a.published, type: a.type })) }, null, 2));
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
