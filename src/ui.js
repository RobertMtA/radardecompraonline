import { safeUrl, categoryName } from './model.js';
export const publicSource = value => {
  const safe = safeUrl(value);
  if (!safe) return '';
  const url = new URL(safe);
  if (['compraradar-20168.web.app', 'compraradar-20168.firebaseapp.com'].includes(url.hostname)) url.hostname = 'radardecompraonline.com';
  return url.href;
};
export const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const money = value => value === null ? 'Consultar precio' : new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value);
export const dateLabel = value => value ? new Date(value).toLocaleDateString('es-AR') : '';
export const image = (item, className = '', eager = false) => `<img class="${className}" src="${e(safeUrl(item.image, 'image') || '/images/guide.svg')}" alt="${e(item.imageAlt)}" loading="${eager ? 'eager' : 'lazy'}" width="640" height="480" referrerpolicy="no-referrer">`;
export function productCard(p) {
  return `<article class="product-card"><a class="product-visual ${p.id.includes('tapo') ? 'warm' : ''}" href="/producto/${e(p.id)}">${image(p)}<span class="tag">${p.example ? 'Ejemplo editorial' : p.offer ? 'En oferta' : 'En el radar'}</span><span class="image-caption">${p.image.startsWith('/images/') ? 'Imagen ilustrativa' : ''}</span></a><div class="product-info"><span class="eyebrow">${e(categoryName(p.category))}</span><h3><a href="/producto/${e(p.id)}">${e(p.title)}</a></h3><p>${e(p.excerpt)}</p><div class="price-line"><strong>${money(p.price)}</strong>${p.previousPrice ? `<del>${money(p.previousPrice)}</del>` : ''}</div>${p.price !== null ? `<small>Verificado el ${dateLabel(p.checkedAt)} · puede variar</small>` : '<small>Precio y disponibilidad en Mercado Libre</small>'}<a class="product-link" href="/producto/${e(p.id)}">Conocer producto <span>↗</span></a></div></article>`;
}
export function articleCard(a) {
  return `<article class="article-card"><a class="article-visual" href="/articulo/${e(a.id)}">${image(a)}</a><div><span class="eyebrow">${a.type === 'resena' ? 'Reseña documental' : 'Guía de compra'} · ${Math.max(1, Math.ceil(a.body.split(/\s+/).length / 180))} min</span><h3><a href="/articulo/${e(a.id)}">${e(a.title)}</a></h3><p>${e(a.excerpt)}</p><a class="inline-link" href="/articulo/${e(a.id)}">Seguir leyendo ↗</a></div></article>`;
}
export function prose(text) {
  // Update legacy editorial mentions at display time without rewriting stored articles.
  return text.replace(/\bcompra\s?radar\b/gi, 'Radar de Compras Online').split('\n').map(line => line.startsWith('## ') ? `<h2>${e(line.slice(3))}</h2>` : line.trim() ? `<p>${e(line)}</p>` : '').join('');
}
let toastTimer;
export function toast(message) { const node = document.querySelector('#toast'); node.textContent = message; node.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { node.hidden = true; }, 6500); }
export function errorMessage(error) {
  const code = error?.code || '';
  if (code.includes('permission-denied')) return 'Acceso denegado. Tu cuenta no está habilitada o faltan desplegar las reglas de Firestore.';
  if (code.includes('unauthorized-domain')) return 'Dominio no autorizado. Agregá este dominio en Firebase Authentication.';
  if (code.includes('operation-not-allowed') || code.includes('configuration-not-found')) return 'Habilitá el proveedor Google en Firebase Authentication.';
  if (code.includes('popup-blocked')) return 'El navegador bloqueó la ventana de Google. Permití ventanas emergentes para este sitio.';
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'Se canceló el inicio de sesión. Podés volver a intentarlo.';
  if (code.includes('unavailable') || code.includes('network')) return 'No se pudo conectar. Revisá tu conexión e intentá de nuevo.';
  return error?.message || 'No se pudo completar la operación. Intentá de nuevo.';
}
