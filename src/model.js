export const categories = [
  { id: 'tecnologia', name: 'Tecnología', icon: '◉', text: 'Ideas para una vida más conectada.' },
  { id: 'hogar-y-cocina', name: 'Hogar y cocina', icon: '⌂', text: 'Pequeñas mejoras para todos los días.' },
  { id: 'herramientas', name: 'Herramientas', icon: '⚒', text: 'Lo que necesitás para tu próximo proyecto.' },
  { id: 'mascotas', name: 'Mascotas', icon: '♧', text: 'Para los que también son parte de la familia.' },
  { id: 'belleza', name: 'Belleza', icon: '✧', text: 'Tu rutina, un poco más simple.' },
];
export const categoryName = id => categories.find(c => c.id === id)?.name || 'General';
export const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const slugify = value => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
export const isSlug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100;
export function safeUrl(value, type = 'external') {
  if (typeof value !== 'string' || value.length > 1800) return '';
  if (type === 'image' && /^\/images\/[a-z0-9-]+\.(svg|png|webp|jpg)$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    if (type === 'market' && !['mercadolibre.com.ar', 'mercadolibre.com', 'meli.la'].some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) return '';
    return url.href;
  } catch { return ''; }
}
const str = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
export function validateProduct(p) {
  if (!isSlug(p.id) || !str(p.title, 2, 120) || !categories.some(c => c.id === p.category)) return 'Revisá el título, el identificador y la categoría.';
  if (!str(p.excerpt, 10, 400) || !str(p.description, 10, 8000) || !str(p.imageAlt, 2, 180)) return 'Completá descripción, resumen y texto alternativo.';
  if (!safeUrl(p.image, 'image') || !safeUrl(p.url, 'market')) return 'Usá una imagen HTTPS o local y un enlace válido de Mercado Libre.';
  if (p.source && !safeUrl(p.source)) return 'La fuente debe ser una URL HTTPS.';
  if (!(p.price === null || (Number.isFinite(p.price) && p.price > 0 && p.price <= 1000000000))) return 'El precio debe ser positivo o quedar vacío.';
  if (!(p.previousPrice === null || (Number.isFinite(p.previousPrice) && p.previousPrice > 0 && p.previousPrice <= 1000000000))) return 'Revisá el precio anterior.';
  if (p.previousPrice !== null && (p.price === null || p.previousPrice <= p.price)) return 'El precio anterior debe superar al precio actual.';
  if (!['published', 'offer', 'featured', 'example', 'affiliate'].every(key => typeof p[key] === 'boolean')) return 'Estado inválido.';
  if (p.example && (p.price !== null || p.affiliate)) return 'Un ejemplo no puede tener precio verificado ni enlace de afiliado. Desmarcá la etiqueta de ejemplo para publicar datos reales.';
  if (p.price !== null && (!Number.isFinite(p.checkedAt) || p.checkedAt <= 0)) return 'Indicá la fecha de verificación del precio.';
  if (!Number.isFinite(p.checkedAt) || p.checkedAt < 0 || p.checkedAt > Date.now() + 300000 || !Number.isFinite(p.updatedAt) || p.updatedAt <= 0 || p.updatedAt > Date.now() + 300000) return 'Fecha inválida o futura.';
  return '';
}
export function validateArticle(a) {
  if (!isSlug(a.id) || !str(a.title, 4, 140) || !['resena', 'guia'].includes(a.type) || !categories.some(c => c.id === a.category)) return 'Revisá título, identificador, tipo y categoría.';
  if (!str(a.excerpt, 10, 400) || !str(a.body, 40, 20000) || !str(a.imageAlt, 2, 180)) return 'Completá resumen, contenido y texto alternativo.';
  if (!safeUrl(a.image, 'image') || (a.source && !safeUrl(a.source))) return 'Revisá las URLs HTTPS de imagen y fuente.';
  if (a.productId && !isSlug(a.productId)) return 'El identificador del producto relacionado no es válido.';
  if (typeof a.published !== 'boolean' || typeof a.example !== 'boolean' || !Number.isFinite(a.updatedAt) || a.updatedAt <= 0 || a.updatedAt > Date.now() + 300000) return 'Estado o fecha inválidos.';
  return '';
}
export function filterProducts(products, { category = '', search = '', offers = false, sort = 'featured' } = {}) {
  const query = normalize(search);
  return products.filter(p => p.published && (!category || p.category === category) && (!offers || p.offer) && normalize(`${p.title} ${p.excerpt} ${categoryName(p.category)}`).includes(query)).sort((a, b) => {
    if (sort === 'price-asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
    if (sort === 'price-desc') return (b.price ?? -Infinity) - (a.price ?? -Infinity);
    if (sort === 'recent') return b.updatedAt - a.updatedAt;
    return Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title, 'es');
  });
}
