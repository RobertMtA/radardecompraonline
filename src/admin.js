import { categories, slugify, validateProduct, validateArticle, safeUrl } from './model.js';
import { e, image, dateLabel, errorMessage, toast } from './ui.js';
import { watchAuth, checkAdmin, login, logout, readCollection, saveDocument, removeDocument, seedMissing, catalogInitialized, initializeCatalog } from './firebase.js';
import { seedProducts, seedArticles } from './seed.js';
import { clearPublicCache, refreshPublic } from './store.js';
const fields = {
  products: [
    ['title', 'Nombre del producto', 'text', 120], ['id', 'Identificador de URL', 'text', 100],
    ['excerpt', 'Resumen para las tarjetas', 'textarea', 400], ['description', 'Descripción completa', 'textarea', 8000],
    ['image', 'URL de imagen o ruta /images/', 'text', 1800], ['imageAlt', 'Texto alternativo de la imagen', 'text', 180],
    ['url', 'Enlace de Mercado Libre o enlace de afiliado', 'url', 1800], ['source', 'Fuente del fabricante (opcional)', 'url', 1800],
    ['price', 'Precio actual ARS (opcional)', 'number'], ['previousPrice', 'Precio anterior ARS (opcional)', 'number'], ['checkedAt', 'Fecha de verificación del precio', 'date'],
  ],
  articles: [
    ['title', 'Título del artículo', 'text', 140], ['id', 'Identificador de URL', 'text', 100],
    ['excerpt', 'Resumen para las tarjetas', 'textarea', 400], ['body', 'Contenido · usá ## para los subtítulos; sin HTML', 'textarea', 20000],
    ['image', 'URL de imagen o ruta /images/', 'text', 1800], ['imageAlt', 'Texto alternativo de la imagen', 'text', 180],
    ['source', 'Fuente consultada (opcional)', 'url', 1800], ['productId', 'Identificador de producto relacionado (opcional)', 'text', 100],
  ],
};
const flags = { products: [['published', 'Publicado'], ['featured', 'Destacado en Home'], ['offer', 'Mostrar en ofertas'], ['affiliate', 'Es un enlace de afiliado'], ['example', 'Es contenido de ejemplo']], articles: [['published', 'Publicado'], ['example', 'Es contenido de ejemplo']] };
export function mountAdmin(root) {
  let disposed = false, unsubscribe, user = null, authorized = false, checking = true, busy = false, generation = 0;
  let active = 'products', editing = null, records = { products: [], articles: [] }, problem = '';
  const alive = () => !disposed;
  function shell(content) {
    if (!alive()) return;
    root.innerHTML = `<div class="breadcrumb"><a href="/">Inicio</a><span>/</span>Panel privado</div><div class="admin-heading"><div><p class="eyebrow">RADAR DE COMPRAS ONLINE · ADMINISTRACIÓN</p><h1>Tu contenido, en el radar.</h1><p>Administrá productos, imágenes, enlaces y artículos.</p></div>${user ? `<div class="account"><span>${e(user.email)}</span><button class="small-button" id="logout">Cerrar sesión</button></div>` : ''}</div>${content}`;
    root.querySelector('#logout')?.addEventListener('click', async () => { try { await logout(); } catch (error) { toast(errorMessage(error)); } });
  }
  function render() {
    if (!alive()) return;
    if (checking) { shell('<div class="loading">Comprobando acceso privado…</div>'); return; }
    if (!authorized) {
      shell(`<section class="login-card"><span class="login-icon">⌑</span><h2>${user ? 'Esta cuenta no tiene acceso' : 'Un panel solo para vos'}</h2><p>${user ? 'Ingresá con el correo de Google autorizado por las reglas de Firebase.' : 'Ingresá con tu cuenta de Google autorizada para administrar el sitio.'}</p>${problem ? `<p class="form-error" role="alert">${e(problem)}</p>` : ''}<button id="login" class="button">${user ? 'Elegir otra cuenta' : 'Continuar con Google'} ↗</button><small>El catálogo es público. La administración requiere conexión y autorización.</small></section>`);
      root.querySelector('#login').addEventListener('click', async event => { event.currentTarget.disabled = true; try { await login(); } catch (error) { if (alive()) { problem = errorMessage(error); render(); } } }); return;
    }
    shell(`<div class="admin-stats"><div><span>Productos</span><strong>${records.products.length}</strong></div><div><span>Artículos</span><strong>${records.articles.length}</strong></div><div><span>Publicados</span><strong>${[...records.products, ...records.articles].filter(p => p.published).length}</strong></div><div><span>Infraestructura</span><strong class="spark-label">Spark · sin servicios pagos</strong></div></div><div class="admin-toolbar"><div class="admin-tabs"><button data-tab="products" aria-pressed="${active === 'products'}">Productos e imágenes</button><button data-tab="articles" aria-pressed="${active === 'articles'}">Artículos</button></div><div class="admin-tools"><button class="small-button" id="seed">Cargar ejemplos faltantes</button><button class="small-button" id="export">Exportar JSON</button></div></div><div class="notice">Las imágenes se administran por URL HTTPS o como archivos estáticos en <code>public/images/</code>. No se usa Cloud Storage. Los borradores solo se ven en este panel.</div>${problem ? `<p class="form-error" role="alert">${e(problem)}</p>` : ''}<div class="admin-layout"><section class="admin-list"><div class="admin-list-title"><h2>${active === 'products' ? 'Productos' : 'Reseñas y guías'}</h2><button class="button small" id="new-record">＋ Nuevo</button></div><label class="sr-only" for="admin-search">Buscar contenido</label><input id="admin-search" type="search" placeholder="Buscar en esta sección…"><div id="admin-records">${listMarkup()}</div><p class="muted">Hasta 200 registros por sección. Exportá una copia antes de cambios grandes.</p></section><section class="admin-editor" id="admin-editor">${editorMarkup()}</section></div>`);
    root.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => { if (busy) return; if (dirty() && !confirm('¿Descartar los cambios sin guardar?')) return; active = button.dataset.tab; editing = null; problem = ''; render(); }));
    root.querySelector('#new-record').addEventListener('click', () => { if (busy || (dirty() && !confirm('¿Descartar los cambios sin guardar?'))) return; editing = { id: '', title: '', category: categories[0].id, type: 'resena', image: '/images/guide.svg', imageAlt: 'Imagen del producto o artículo', published: false, featured: false, offer: false, affiliate: false, example: false }; problem = ''; render(); root.querySelector('[name=title]').focus(); });
    root.querySelector('#admin-search').addEventListener('input', event => { root.querySelectorAll('[data-record-row]').forEach(row => { row.hidden = !row.dataset.title.includes(event.target.value.toLocaleLowerCase('es')); }); });
    root.querySelector('#seed').addEventListener('click', () => action(async () => { const count = await seedMissing(seedProducts, seedArticles, records.products, records.articles); await reload(); toast(count ? `${count} ejemplos guardados. No se sobrescribió contenido existente.` : 'Todos los ejemplos ya estaban cargados.'); }));
    root.querySelector('#export').addEventListener('click', () => { const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...records }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'radar-de-compras-online-contenido.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
    bindList(); bindEditor();
  }
  function listMarkup() {
    return records[active].map(item => `<article class="admin-record" data-record-row data-title="${e(item.title.toLocaleLowerCase('es'))}"><div>${image(item)}<span><strong>${e(item.title)}</strong><small>${item.published ? 'Publicado' : 'Borrador'} · ${dateLabel(item.updatedAt)}</small></span></div><button class="small-button" data-edit="${e(item.id)}" aria-label="Editar ${e(item.title)}">Editar</button></article>`).join('') || '<div class="empty compact"><h3>Todavía no hay contenido</h3><p>Creá tu primer registro o cargá los ejemplos.</p></div>';
  }
  function dirty() { return root.querySelector('#editor-form')?.dataset.dirty === 'true'; }
  function bindList() {
    root.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => { if (busy || (dirty() && !confirm('¿Descartar los cambios sin guardar?'))) return; editing = { ...records[active].find(item => item.id === button.dataset.edit) }; problem = ''; render(); if (innerWidth < 900) root.querySelector('#admin-editor').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  }
  function editorMarkup() {
    if (!editing) return '<div class="editor-empty"><span>▤</span><h2>Elegí qué querés editar</h2><p>O creá un producto, una reseña o una guía nueva.</p></div>';
    const exists = records[active].some(item => item.id === editing.id);
    return `<div class="editor-heading"><h2>${exists ? 'Editar' : 'Crear'} ${active === 'products' ? 'producto' : 'artículo'}</h2><button class="text-button" id="cancel-edit">Cerrar ×</button></div><form id="editor-form" data-dirty="false"><div class="form-two"><label>Categoría<select name="category">${categories.map(c => `<option value="${c.id}" ${editing.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>${active === 'articles' ? `<label>Tipo<select name="type"><option value="resena" ${editing.type === 'resena' ? 'selected' : ''}>Reseña</option><option value="guia" ${editing.type === 'guia' ? 'selected' : ''}>Guía</option></select></label>` : ''}</div>${fields[active].map(([name, label, type, max]) => {
      let value = editing[name] ?? ''; if (name === 'checkedAt') value = value ? new Date(value).toISOString().slice(0, 10) : '';
      const optional = ['source', 'price', 'previousPrice', 'checkedAt', 'productId'].includes(name);
      return `<label>${label}${type === 'textarea' ? `<textarea name="${name}" maxlength="${max}" rows="${name === 'body' || name === 'description' ? 10 : 3}" ${optional ? '' : 'required'}>${e(value)}</textarea>` : `<input name="${name}" type="${type}" value="${e(value)}" ${max ? `maxlength="${max}"` : ''} ${type === 'number' ? 'min="0.01" max="1000000000" step="0.01"' : ''} ${name === 'id' ? `pattern="[a-z0-9]+(-[a-z0-9]+)*" ${exists ? 'readonly' : ''}` : ''} ${optional ? '' : 'required'}>`}</label>`;
    }).join('')}<div class="image-preview"><img id="image-preview" src="${e(safeUrl(editing.image, 'image') || '/images/guide.svg')}" alt="Vista previa de la imagen" width="160" height="120"><span>Vista previa<br><small>Usá imágenes propias o con permiso de uso.</small></span></div><fieldset class="checkboxes"><legend>Visibilidad y etiquetas</legend>${flags[active].map(([name, label]) => `<label><input name="${name}" type="checkbox" ${editing[name] ? 'checked' : ''}>${label}</label>`).join('')}</fieldset><p class="form-error" id="editor-error" role="alert"></p><div class="editor-actions"><button class="button" type="submit">Guardar cambios</button>${exists ? '<button class="danger-button" type="button" id="delete-record">Eliminar</button>' : ''}</div><p class="muted">Los cambios publicados se guardan en Firestore. El catálogo puede tardar hasta 5 minutos en refrescar una copia guardada.</p></form>`;
  }
  function bindEditor() {
    const form = root.querySelector('#editor-form'); if (!form) return;
    form.addEventListener('input', event => { form.dataset.dirty = 'true'; if (event.target.name === 'title' && !records[active].some(item => item.id === editing.id) && !form.elements.id.dataset.manual) form.elements.id.value = slugify(event.target.value); if (event.target.name === 'id') event.target.dataset.manual = 'true'; if (event.target.name === 'image') { const src = safeUrl(event.target.value, 'image'); if (src) root.querySelector('#image-preview').src = src; } });
    root.querySelector('#cancel-edit').addEventListener('click', () => { if (busy || (dirty() && !confirm('¿Descartar los cambios sin guardar?'))) return; editing = null; render(); });
    form.addEventListener('submit', event => {
      event.preventDefault(); if (busy) return;
      const data = new FormData(form), item = {};
      for (const [name] of fields[active]) item[name] = String(data.get(name) || '').trim();
      item.category = data.get('category'); item.updatedAt = Date.now();
      for (const [name] of flags[active]) item[name] = data.has(name);
      if (active === 'products') { item.price = item.price ? Number(item.price) : null; item.previousPrice = item.previousPrice ? Number(item.previousPrice) : null; item.checkedAt = item.checkedAt ? new Date(`${item.checkedAt}T12:00:00`).getTime() : 0; }
      else item.type = data.get('type');
      const validation = active === 'products' ? validateProduct(item) : validateArticle(item);
      const error = root.querySelector('#editor-error'); if (validation) { error.textContent = validation; return; }
      if (!records[active].some(record => record.id === editing.id) && records[active].some(record => record.id === item.id)) { error.textContent = 'Ese identificador ya existe. Elegí otro para no sobrescribirlo.'; return; }
      action(async () => { await saveDocument(active, item); form.dataset.dirty = 'false'; editing = { ...item }; await reload(); toast(item.published ? 'Contenido publicado y guardado.' : 'Borrador guardado. Solo lo ve la administración.'); }, true);
    });
    root.querySelector('#delete-record')?.addEventListener('click', () => { if (busy || !confirm(`¿Eliminar definitivamente “${editing.title}”? Esta acción no se puede deshacer.`)) return; action(async () => { await removeDocument(active, editing.id); editing = null; await reload(); toast('Contenido eliminado.'); }); });
  }
  async function action(task, preserveForm = false) {
    if (busy || !authorized || !alive()) return; busy = true; problem = '';
    root.querySelectorAll('button').forEach(button => { button.disabled = true; });
    try { if (!navigator.onLine) throw new Error('El panel necesita conexión para guardar cambios.'); await task(); clearPublicCache(); await refreshPublic(true); if (alive()) render(); }
    catch (error) { if (alive()) { problem = errorMessage(error); const target = root.querySelector('#editor-error'); if (preserveForm && target) target.textContent = problem; else toast(problem); } }
    finally { busy = false; if (alive()) root.querySelectorAll('button').forEach(button => { button.disabled = false; }); }
  }
  async function reload() { const [products, articles] = await Promise.all([readCollection('products', true), readCollection('articles', true)]); if (alive()) records = { products, articles }; }
  function beforeUnload(event) { if (dirty() || busy) { event.preventDefault(); event.returnValue = ''; } }
  function beforeNavigate(event) { if ((dirty() || busy) && !confirm(busy ? 'Hay una operación en curso. ¿Salir del panel?' : '¿Salir del panel y descartar cambios sin guardar?')) event.preventDefault(); }
  window.addEventListener('beforeunload', beforeUnload);
  window.addEventListener('comprarradar:navigate', beforeNavigate);
  render();
  (async () => { try {
    unsubscribe = await watchAuth(async nextUser => {
      const token = ++generation; user = nextUser; authorized = false; checking = true; editing = null; problem = ''; records = { products: [], articles: [] }; render();
      try { if (nextUser) { await checkAdmin(); if (token !== generation || !alive()) return; await reload(); if (token !== generation || !alive()) return; if (!(await catalogInitialized())) { await initializeCatalog(seedProducts, seedArticles, records.products, records.articles); await reload(); clearPublicCache(); } if (token !== generation || !alive()) return; authorized = true; } }
      catch (error) { if (token === generation) problem = errorMessage(error); }
      finally { if (token === generation && alive()) { checking = false; render(); } }
    });
    if (disposed) unsubscribe();
  } catch (error) { checking = false; problem = errorMessage(error); render(); } })();
  return () => { disposed = true; generation++; unsubscribe?.(); records = { products: [], articles: [] }; window.removeEventListener('beforeunload', beforeUnload); window.removeEventListener('comprarradar:navigate', beforeNavigate); };
}
