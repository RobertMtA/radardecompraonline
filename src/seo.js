export const siteName = 'Radar de Compras Online';
const origin = 'https://radardecompraonline.com';
export const categorySeo = {
  tecnologia: { title: 'Tecnología y accesorios en Argentina', description: 'Explorá tecnología y accesorios en Argentina: características, compatibilidad y análisis documentales para comparar antes de comprar.' },
  'hogar-y-cocina': { title: 'Hogar y cocina', description: 'Conocé productos para el hogar y la cocina. Revisá funciones, medidas y cuidados para elegir según tu espacio y tus necesidades.' },
  herramientas: { title: 'Herramientas para el hogar', description: 'Explorá herramientas para el hogar y tus proyectos. Compará características, alimentación y usos antes de elegir un modelo.' },
  mascotas: { title: 'Productos para mascotas', description: 'Conocé productos para mascotas: accesorios para alimentación, higiene y cuidado cotidiano. Revisá tamaños, materiales y usos.' },
  belleza: { title: 'Belleza y cuidado personal', description: 'Explorá productos de belleza y cuidado personal. Consultá funciones, accesorios y recomendaciones de uso antes de comprar.' },
};
export function detailDescription(record, kind) {
  const excerpt = record.excerpt.replace(/\bcompra\s?radar\b/gi, siteName).replace(/\s+/g, ' ').trim();
  const text = `${kind} de ${record.title}. ${excerpt}`;
  if (text.length <= 170) return text;
  const cut = text.slice(0, 167);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}
export function updateSeo(title, description) {
  const fullTitle = `${title} · ${siteName}`;
  document.title = fullTitle;
  const path = location.pathname.replace(/\/$/, '') || '/';
  const url = origin + path;
  let canonical = document.querySelector('link[rel=canonical]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
  const category = new URLSearchParams(location.search).get('categoria');
  canonical.href = path === '/catalogo' && categorySeo[category] ? `${origin}/categoria/${category}` : url;
  const values = {
    description, 'og:title': fullTitle, 'og:description': description,
    'og:url': url, 'twitter:title': fullTitle, 'twitter:description': description,
    robots: path === '/admin' || path === '/buscar' || new URLSearchParams(location.search).has('q') || title === 'Página no encontrada' ? 'noindex, follow' : 'index, follow',
  };
  for (const [name, content] of Object.entries(values)) {
    document.querySelector(`meta[name="${name}"],meta[property="${name}"]`).content = content;
  }
}
