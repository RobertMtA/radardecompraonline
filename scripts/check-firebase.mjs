import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, query, where, limit, getDocs, doc, getDoc, setDoc, setLogLevel } from 'firebase/firestore/lite';
setLogLevel('silent'); // Expected permission-denied checks are reported explicitly below.
const app = initializeApp(JSON.parse(readFileSync('public/firebase-config.json', 'utf8')), 'public-integration-check');
const db = getFirestore(app);
async function denied(label, task) { try { await task(); throw new Error(`${label}: acceso inesperadamente permitido`); } catch (error) { assert.equal(error.code, 'permission-denied', `${label}: ${error.message}`); console.log(`OK: ${label} denegado`); } }
try {
  for (const name of ['products', 'articles']) { const result = await getDocs(query(collection(db, name), where('published', '==', true), limit(200))); console.log(`OK: lectura pública filtrada de ${name} (${result.size} documentos)`); }
  await getDoc(doc(db, 'site', 'catalog')); console.log('OK: marcador público de inicialización accesible');
  await denied('lectura de catálogo sin filtro de publicación', () => getDocs(query(collection(db, 'products'), limit(200))));
  await denied('lectura de artículos sin límite', () => getDocs(query(collection(db, 'articles'), where('published', '==', true))));
  await denied('acceso anónimo al panel', () => getDoc(doc(db, 'adminAccess', 'unauthenticated-check')));
  await denied('escritura anónima', () => setDoc(doc(db, 'products', 'security-check-no-write'), { published: true }));
  console.log('Verificación completada: no se creó ni modificó contenido.');
} finally { await deleteApp(app); }
