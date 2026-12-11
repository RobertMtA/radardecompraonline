import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, query, where, limit, getDocs } from 'firebase/firestore/lite';
import { categories, validateProduct, validateArticle } from '../src/model.js';
const origin = 'https://radardecompraonline.com';
export async function publicSitemap() {
  const app = initializeApp(JSON.parse(readFileSync('public/firebase-config.json', 'utf8')), 'sitemap-read-only');
  try {
    const urls = new Set(['/', '/catalogo', '/ofertas', '/resenas', '/guias', '/transparencia', '/privacidad', ...categories.map(c => `/categoria/${c.id}`)].map(p => origin + p));
    const counts = {};
    for (const [name, prefix, validate] of [['products', 'producto', validateProduct], ['articles', 'articulo', validateArticle]]) {
      // Match the public catalogue query; never read drafts or write to Firestore.
      const docs = await getDocs(query(collection(getFirestore(app), name), where('published', '==', true), limit(200)));
      counts[name] = 0;
      for (const doc of docs.docs) {
        const record = { ...doc.data(), id: doc.id };
        if (validate(record)) continue;
        urls.add(`${origin}/${prefix}/${encodeURIComponent(doc.id)}`); counts[name]++;
      }
    }
    const sorted = [...urls].sort();
    if (sorted.some(u => /\/(admin|buscar)(?:[/?#]|$)/.test(u) || new URL(u).search || new URL(u).hash)) throw new Error('URL no elegible en sitemap');
    return { urls: sorted, counts, xml: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sorted.map(u => `  <url><loc>${u.replaceAll('&', '&amp;')}</loc></url>`).join('\n') + '\n</urlset>\n' };
  } finally { await deleteApp(app); }
}
export async function writePublicSitemap() {
  const result = await publicSitemap(); writeFileSync('public/sitemap.xml', result.xml); console.log(`Sitemap actualizado: ${result.urls.length} URLs`, result.counts); return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--write')) await writePublicSitemap();
  else {
    const result = await publicSitemap();
    const current = [...readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const missing = result.urls.filter(u => !current.includes(u));
    const extra = current.filter(u => !result.urls.includes(u));
    const duplicates = current.filter((u,i) => current.indexOf(u) !== i);
    console.log(JSON.stringify({ expected: result.urls.length, actual: current.length, missing, extra, duplicates }, null, 2));
    if (missing.length || extra.length || duplicates.length) process.exitCode = 1;
  }
}
