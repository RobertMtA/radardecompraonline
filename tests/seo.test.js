import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderPublicPage } from '../src/pages.js';
const state = JSON.parse(readFileSync('src/public-snapshot.json','utf8'));
const urls=[...readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
test('todas las páginas del sitemap tienen contenido antes de consultar Firebase',()=>{
 for(const href of urls){ let title; const body=renderPublicPage(new URL(href),state,t=>title=t); assert.notEqual(title,'Página no encontrada',href); assert.match(body,/<h1>/,href); const path=new URL(href).pathname; const html=readFileSync(path==='/'?'dist/index.html':'dist'+path+'.html','utf8'); assert.match(html,/<meta name="robots" content="index, follow">/); assert.ok(html.includes(`rel="canonical" href="${href}"`)); assert.ok(html.includes(body)); }
});
test('Philips existe en copia publicada y conserva su descripción completa',()=>{
 const p=state.products.find(p=>p.id==='depiladora-philips-bre247-00-serie-4000'); assert.ok(p); const html=renderPublicPage(new URL('https://radardecompraonline.com/producto/'+p.id),state,()=>{}); assert.ok(html.includes(p.title)); assert.ok(html.includes('¿Qué conviene saber?'));
});
test('admin sigue fuera del sitemap y bloqueado en robots y cabeceras',()=>{
 assert.ok(!urls.some(u=>new URL(u).pathname.startsWith('/admin'))); assert.match(readFileSync('public/robots.txt','utf8'),/Disallow: \/admin/); assert.match(readFileSync('dist/admin.html','utf8'),/content="noindex, follow"/); const config=JSON.parse(readFileSync('firebase.json','utf8')); assert.ok(config.hosting.headers.some(h=>h.source==='/admin'&&h.headers.some(v=>v.key==='X-Robots-Tag'&&v.value.includes('noindex'))));
});
