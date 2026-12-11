import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, collection, query, where, limit, getDocs, doc, getDoc, setDoc, deleteDoc, connectFirestoreEmulator, writeBatch } from 'firebase/firestore/lite';
let servicePromise;
export function services() {
  if (!servicePromise) servicePromise = (async () => {
    const response = await fetch('/firebase-config.json', { cache: 'no-store', signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw new Error('No se encontró la configuración de Firebase.');
    const config = await response.json();
    if (config.projectId !== 'compraradar-20168' || !config.apiKey || !config.appId) throw new Error('Configuración de Firebase incorrecta.');
    const app = initializeApp(config);
    const auth = getAuth(app);
    const db = getFirestore(app);
    if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') { connectAuthEmulator(auth, 'http://127.0.0.1:9099'); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
    return { app, auth, db };
  })().catch(error => { servicePromise = null; throw error; });
  return servicePromise;
}
export async function checkAdmin() { const { auth, db } = await services(); if (!auth.currentUser) return false; await getDoc(doc(db, 'adminAccess', auth.currentUser.uid)); return true; }
export async function catalogInitialized() { const { db } = await services(); const snapshot = await getDoc(doc(db, 'site', 'catalog')); return snapshot.exists() && snapshot.data().initialized === true; }
export async function initializeCatalog(products, articles, existingProducts, existingArticles) { const { db } = await services(); await seedMissing(products, articles, existingProducts, existingArticles); await setDoc(doc(db, 'site', 'catalog'), { initialized: true }); }
export async function readCollection(name, admin = false) {
  const { db } = await services();
  const request = admin ? query(collection(db, name), limit(200)) : query(collection(db, name), where('published', '==', true), limit(200));
  const snapshot = await getDocs(request);
  return snapshot.docs.map(document => ({ ...document.data(), id: document.id }));
}
export async function login() { const { auth } = await services(); const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, provider); }
export async function logout() { const { auth } = await services(); return signOut(auth); }
export async function watchAuth(callback) { const { auth } = await services(); return onAuthStateChanged(auth, callback); }
export async function saveDocument(name, value) { const { db } = await services(); await setDoc(doc(db, name, value.id), value); }
export async function removeDocument(name, id) { const { db } = await services(); await deleteDoc(doc(db, name, id)); }
export async function seedMissing(products, articles, existingProducts, existingArticles) {
  const { db } = await services(); const batch = writeBatch(db); let count = 0;
  for (const [name, incoming, existing] of [['products', products, existingProducts], ['articles', articles, existingArticles]]) for (const item of incoming) if (!existing.some(current => current.id === item.id)) { batch.set(doc(db, name, item.id), item); count++; }
  if (count) await batch.commit(); return count;
}
