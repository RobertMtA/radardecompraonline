import { readFileSync, writeFileSync } from 'node:fs';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, query, where, limit, getDocs } from 'firebase/firestore/lite';
const app = initializeApp(JSON.parse(readFileSync('public/firebase-config.json', 'utf8')), 'brand-read-only');
try {
  const db = getFirestore(app);
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  const entries = [];
  for (const name of ['products', 'articles']) {
    const docs = await getDocs(query(collection(db, name), where('published', '==', true), limit(200)));
    for (const doc of docs.docs) entries.push(`  <url><loc>https://radardecompraonline.com/${name === 'products' ? 'producto' : 'articulo'}/${encodeURIComponent(doc.id)}</loc></url>`);
    const legacy = docs.docs.filter(doc => /compra\s?radar/i.test(JSON.stringify(doc.data())));
    console.log(`${name}: ${docs.size} documentos públicos; ${legacy.length} con menciones antiguas (sin modificar Firestore).`);
    for (const doc of legacy) console.log(`  ${doc.id}: ${JSON.stringify(Object.fromEntries(Object.entries(doc.data()).filter(([, value]) => typeof value === 'string' && /compra\s?radar/i.test(value)).map(([key, value]) => [key, key === 'source' ? value : value.match(/.{0,60}compra\s?radar.{0,80}/gi)])))}`);
  }
  if (process.argv.includes('--sitemap')) { const { writePublicSitemap } = await import('./sitemap.mjs'); await writePublicSitemap(); }
} finally { await deleteApp(app); }
