import snapshot from './public-snapshot.json';
import { readCollection, catalogInitialized } from './firebase.js';
import { seedProducts, seedArticles } from './seed.js';
import { validateProduct, validateArticle } from './model.js';
const KEY = 'comprarradar.public.v2';
export const state = { products: snapshot.products, articles: snapshot.articles, source: 'snapshot', error: '', savedAt: 0 };
try { const cached = JSON.parse(localStorage.getItem(KEY) || 'null'); if (cached && cached.savedAt > snapshot.generatedAt && Array.isArray(cached.products) && Array.isArray(cached.articles) && cached.products.every(p => !validateProduct(p) && p.published) && cached.articles.every(a => !validateArticle(a) && a.published)) Object.assign(state, cached, { source: 'cache' }); } catch { /* A broken public cache never blocks the app. */ }
let pending;
export async function refreshPublic(force = false) {
  if (pending) return pending;
  if (!force && state.source !== 'example' && Date.now() - state.savedAt < 300000) return state;
  pending = (async () => {
    try {
      const [products, articles, initialized] = await Promise.all([readCollection('products'), readCollection('articles'), catalogInitialized()]);
      if (!initialized && products.length === 0 && articles.length === 0) { throw new Error('Catálogo remoto no disponible; se conserva la copia publicada.'); }
      Object.assign(state, { products: products.filter(p => !validateProduct(p)), articles: articles.filter(a => !validateArticle(a)), source: 'firebase', error: '', savedAt: Date.now() });
      try { localStorage.setItem(KEY, JSON.stringify({ products: state.products, articles: state.articles, savedAt: state.savedAt })); } catch { /* Cache is optional. */ }
    } catch (error) { state.error = error.code || error.message; }
    return state;
  })().finally(() => { pending = null; });
  return pending;
}
export function clearPublicCache() { try { localStorage.removeItem(KEY); } catch {} state.savedAt = 0; }
