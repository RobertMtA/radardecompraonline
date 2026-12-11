import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, query, where, limit, getDocs } from 'firebase/firestore/lite';
import { renderPublicPage } from '../src/pages.js';
import { validateProduct, validateArticle } from '../src/model.js';
import { e } from '../src/ui.js';
const origin = 'https://radardecompraonline.com';
if (process.argv.includes('--fetch')) {
  const app = initializeApp(JSON.parse(readFileSync('public/firebase-config.json','utf8')), 'public-build');
  try {
    const result = { generatedAt: Date.now() };
    for (const [name, validate] of [['products',validateProduct],['articles',validateArticle]]) {
      const docs = await getDocs(query(collection(getFirestore(app),name),where('published','==',true),limit(200)));
      result[name] = docs.docs.map(d=>({...d.data(),id:d.id}));
      if (!result[name].length || result[name].some(r=>validate(r))) throw Error('Catálogo vacío o inválido: '+name);
    }
    writeFileSync('src/public-snapshot.json', JSON.stringify(result));
    console.log('Copia pública verificada:',result.products.length,'productos y',result.articles.length,'artículos');
  } finally { await deleteApp(app); }
} else {
  const state = JSON.parse(readFileSync('src/public-snapshot.json','utf8'));
  const template = readFileSync('dist/index.html','utf8').replace(/<link rel="canonical"[^>]*>/g, '');
  const urls = [...readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const expected = [...state.products.map(p=>origin+'/producto/'+p.id),...state.articles.map(a=>origin+'/articulo/'+a.id)];
  if(expected.some(u=>!urls.includes(u)) || urls.some(u=>/\/(admin|buscar)(?:\/|$)/.test(new URL(u).pathname))) throw Error('Sitemap no coincide con catálogo público');
  for (const href of urls) {
    const url = new URL(href); let title, description;
    const body = renderPublicPage(url,state,(t,d)=>{title=t;description=d;});
    if (!body.includes('<h1>') || title==='Página no encontrada') throw Error('Página sin contenido: '+href);
    let html=template.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>`<main id="main" class="wrap" tabindex="-1">${body}</main>`)
      .replace(/<title>[\s\S]*?<\/title>/,()=>`<title>${e(title)} · Radar de Compras Online</title>`)
      .replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${e(description)}">`)
      .replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${e(title)} � Radar de Compras Online">`)
      .replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${e(description)}">`)
      .replace(/<meta property="og:url" content="[^"]*">/,()=>`<meta property="og:url" content="${e(href)}">`)
      .replace('</head>',`<link rel="canonical" href="${e(href)}"></head>`);
    if(url.pathname==='/') writeFileSync('dist/index.html',html);
    else { const target='dist'+url.pathname+'.html'; mkdirSync(target.slice(0,target.lastIndexOf('/')),{recursive:true}); writeFileSync(target,html); }
  }
  for(const path of ['admin','buscar']) writeFileSync('dist/'+path+'.html',template.replace('content="index, follow"','content="noindex, follow"'));
  console.log('HTML con contenido y canonical propio:',urls.length,'páginas. /admin y /buscar: noindex.');
}
