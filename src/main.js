import { renderPublicPage } from './pages.js';
import { updateSeo, categorySeo, detailDescription } from './seo.js';
import './style.css';
import { categories, categoryName, filterProducts, normalize, safeUrl } from './model.js';
import { e, money, dateLabel, image, productCard, articleCard, prose, toast, publicSource } from './ui.js';
import { state, refreshPublic } from './store.js';
const main = document.querySelector('#main');
let routeSequence = 0;
let adminCleanup;
function pageTitle(title) { updateSeo(title, 'Panel privado de Radar de Compras Online.'); }
export async function render() {
  const sequence = ++routeSequence;
  if (adminCleanup) { adminCleanup(); adminCleanup = null; }
  const url = new URL(location.href); const path = url.pathname.replace(/\/$/, '') || '/';
  document.body.classList.toggle('admin-page', path === '/admin');
  document.querySelectorAll('[data-nav]').forEach(a => { const active = a.dataset.nav === path || (a.dataset.nav === '/catalogo' && path.startsWith('/categoria')); if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (path === '/admin') { pageTitle('Panel privado'); main.innerHTML = '<div class="loading">Abriendo panel privado…</div>'; const { mountAdmin } = await import('./admin.js'); if (sequence === routeSequence) adminCleanup = await mountAdmin(main); return; }
  const urlNormalized = new URL(url); urlNormalized.pathname = path;
  main.innerHTML = renderPublicPage(urlNormalized, state, updateSeo);
  const filters = document.querySelector('#catalog-filters');
  if (filters) { const apply = event => { event.preventDefault(); const next = new URL(location.href); const data = new FormData(filters); for (const key of ['q', 'orden']) data.get(key) ? next.searchParams.set(key, data.get(key)) : next.searchParams.delete(key); navigate(next.pathname + next.search); }; filters.addEventListener('submit', apply); filters.querySelector('select').addEventListener('change', apply); }
  document.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { if (!img.src.endsWith('/images/guide.svg')) img.src = '/images/guide.svg'; }, { once: true }));
  connection();
}
function navigate(href) { if (!window.dispatchEvent(new Event('comprarradar:navigate', { cancelable: true }))) return; history.pushState({}, '', href); document.querySelector('.nav').classList.remove('open'); document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false'); render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
document.addEventListener('click', event => { const link = event.target.closest('a'); if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return; const url = new URL(link.href, location.href); if (url.origin !== location.origin || url.hash) return; event.preventDefault(); navigate(url.pathname + url.search); });
window.addEventListener('popstate', () => render());
document.querySelector('#global-search').addEventListener('submit', event => { event.preventDefault(); const q = document.querySelector('#global-query').value.trim(); navigate(`/buscar${q ? `?q=${encodeURIComponent(q)}` : ''}`); });
document.querySelector('#menu-toggle').addEventListener('click', event => { const open = document.querySelector('.nav').classList.toggle('open'); event.currentTarget.setAttribute('aria-expanded', String(open)); });
function connection() {
  const node = document.querySelector('#connection'); const admin = location.pathname.startsWith('/admin');
  document.querySelector('#network-status').textContent = navigator.onLine ? 'En línea · Argentina' : 'Sin conexión';
  let message = !navigator.onLine ? 'Estás sin conexión. Podés leer el contenido guardado; los enlaces externos y el panel necesitan internet.' : !admin && state.error ? `No pudimos actualizar el catálogo. ${state.source === 'example' ? 'Mostramos los ejemplos incluidos.' : 'Mostramos una copia guardada; puede estar desactualizada.'}` : '';
  node.hidden = !message; node.textContent = message;
}
window.addEventListener('offline', connection); window.addEventListener('online', async () => { connection(); await refreshPublic(true); if (!location.pathname.startsWith('/admin')) render(); });
let installPrompt;
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; document.querySelector('#install').hidden = false; });
document.querySelector('#install').addEventListener('click', async () => { if (!installPrompt) return; await installPrompt.prompt(); installPrompt = null; document.querySelector('#install').hidden = true; });
window.addEventListener('appinstalled', () => { document.querySelector('#install').hidden = true; });
document.querySelector('#year').textContent = new Date().getFullYear();
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => toast('No se pudo activar el modo sin conexión. Podés seguir navegando.'));
// Avoid a temporary noindex/404 while a direct product or article URL loads.
// The published snapshot is ready before the first render, even without Firestore.
await render();
refreshPublic().then(() => { if (!location.pathname.startsWith('/admin')) render(); });
