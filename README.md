# Radar de Compras Online

Web de afiliados independiente para Mercado Libre Argentina, adaptable a computadora y celular e instalable como PWA. Proyecto Firebase existente: **`compraradar-20168`**, sin espacios. Los identificadores técnicos conservan sus valores originales; la marca pública y el nombre de instalación son **Radar de Compras Online**.

## Qué incluye

- Home con selección editorial y acceso a categorías.
- Catálogo de **tecnología, hogar y cocina, herramientas, mascotas y belleza**.
- Buscador de productos y artículos, filtros y orden por precio o fecha.
- Página de ofertas y fichas de producto con enlaces a Mercado Libre.
- Reseñas, guías y páginas de transparencia y privacidad.
- Panel privado en **`/admin`**, con Google Authentication y permisos verificados por Firestore.
- Creación, edición y eliminación de productos y artículos; imágenes por URL, enlaces de afiliado, precios manuales, fuentes, destacados, ofertas y borradores.
- Caché de contenido público, shell e imágenes locales para lectura sin conexión. La administración y los enlaces externos necesitan internet.

## Ejecutar en local

Requisitos: **Node.js 22.12 o posterior** y npm. No necesitás Java para usar la app normalmente.

```powershell
cd C:\Users\rober\Desktop\CompraRadar
npm install
npm run dev
```

Abrí **http://localhost:5173** o el puerto que indique Vite. Si el puerto está ocupado, Vite puede elegir otro. Usá `localhost` para iniciar sesión con Google; una IP de red local requiere configuración adicional de dominios y HTTPS.

La configuración real de la app web ya está en `public/firebase-config.json`. Para recuperarla si falta:

```powershell
npx -y firebase-tools@latest login
npm run firebase:connect
```

El script usa exclusivamente `compraradar-20168`, encuentra o registra la app web `comprarradar` y descarga su configuración. La configuración web de Firebase contiene identificadores públicos, no una clave de administrador. Nunca copies tokens OAuth ni archivos de cuentas de servicio a `public/`.

## Entrar al panel privado

1. Abrí **http://localhost:5173/admin**.
2. Elegí **Continuar con Google** e ingresá con **la misma cuenta de Google de la sesión actual de Firebase**, autorizada en `isAdmin()` de `firestore.rules`.
3. En el primer ingreso autorizado se guardan en Firestore los ejemplos que falten y el marcador de inicialización. No se reemplazan documentos existentes.
4. Editá o creá contenido y marcá **Publicado** para hacerlo visible. Sin esa marca, queda como borrador y solo lo lee la administración.

El proveedor Google y las reglas de Firestore fueron desplegados en el proyecto. No hay contraseña compartida ni un «modo administrador» activable desde el navegador.

### Dominio autorizado para desarrollo

Si Google muestra `auth/unauthorized-domain`, abrí [Authentication → Configuración → Dominios autorizados](https://console.firebase.google.com/project/compraradar-20168/authentication/settings) y agregá **`localhost`**, sin protocolo ni puerto. Para producción, verificá también **`compraradar-20168.web.app`** y **`compraradar-20168.firebaseapp.com`**. Agregá tu dominio personalizado si lo usás.

La CLI instalada permite desplegar proveedores de acceso, pero no admite `auth.authorizedDomains` en `firebase.json`; los dominios se administran en la consola. Su estado no se pudo revisar desde un navegador conectado en esta sesión. Si la ventana de Google se bloquea, permití ventanas emergentes para el sitio.

### Cambiar el administrador

La autorización se hace en el servidor mediante **correo verificado + proveedor Google**, en `isAdmin()` de `firestore.rules`. Para cambiar de cuenta, editá ese correo y volvé a desplegar las reglas. Cambiar el frontend no otorga acceso. El `supportEmail` del proveedor Google está en `firebase.json`.

```powershell
npx -y firebase-tools@latest deploy --only firestore:rules --project compraradar-20168
```

## Productos y artículos de ejemplo

Incluye **Redmi Buds 6 Play** y **cámara Tapo C200**, dos reseñas documentales y una guía para comparar compras. Antes de la primera inicialización del panel, el catálogo muestra estos ejemplos incluidos en el código. Luego usa el contenido publicado de Firestore. Eliminar todos los productos después de inicializar deja el catálogo vacío; no los vuelve a crear automáticamente.

- Las imágenes iniciales son **ilustraciones locales**, identificadas como tales, reemplazables desde el panel.
- No se inventaron precios, porcentajes de descuento, stock, estrellas ni experiencias de uso.
- Las selecciones de ejemplo en Ofertas no representan promociones verificadas.
- Los enlaces iniciales abren búsquedas de Mercado Libre; **no son enlaces de afiliado y no generan comisiones**.
- Para monetizar, obtené tus enlaces desde [Afiliados y Creadores de Mercado Libre](https://www.mercadolibre.com.ar/l/afiliados), pegá cada enlace en el panel, desmarcá **Es contenido de ejemplo** y marcá **Es un enlace de afiliado**.
- Los enlaces comerciales se abren con `rel="sponsored noopener noreferrer"`. El aviso de comisión se muestra junto al botón cuando corresponde.
- Para publicar un precio, cargalo en ARS e indicá la fecha de verificación. No hay sincronización automática con la API de Mercado Libre.

Fuentes de las fichas iniciales: [Xiaomi](https://www.mi.com/es/product/redmi-buds-6-play/specs/) y [TP-Link Argentina](https://www.tp-link.com/ar/home-networking/cloud-camera/tapo-c200/). Las reseñas explicitan que se basan en documentación y que los productos no fueron probados físicamente.

## Administrar imágenes sin Cloud Storage

El panel permite cambiar la URL y el texto alternativo, con vista previa. Usá una **URL HTTPS** de una imagen propia o que tengas autorización para utilizar. También podés colocar archivos en `public/images/`, indicar una ruta como `/images/mi-producto.webp` y volver a compilar y desplegar Hosting. Para las rutas locales, se admiten nombres en minúsculas con letras, números y guiones y extensiones `svg`, `png`, `webp` o `jpg`.

No hay subida a Cloud Storage ni otro almacenamiento pago. Las imágenes externas dependen de su servidor y no se garantiza que estén disponibles sin conexión. Usá tamaños razonables para cuidar la cuota de Hosting.

## Probar la PWA y la versión de producción

```powershell
npm run build
npm run preview
```

Abrí **http://localhost:4175**. En Chrome o Edge, usá **Instalar app** cuando el navegador lo ofrezca. En Safari de iPhone: Compartir → Agregar a inicio. El service worker se registra únicamente en la compilación de producción, mediante HTTPS o `localhost`.

Para probar offline: visitá la app conectada, esperá la activación del service worker y luego desconectá internet y recargá una guía o ficha pública. Los recursos locales y la última copia pública quedan disponibles. Los datos de acceso y los borradores del panel no se guardan en la caché pública. Un contenido previamente público puede seguir en una copia offline hasta que el navegador vuelva a conectarse y actualice; nunca publiques datos privados en fichas o artículos.

## Desplegar en Firebase Hosting

Identidad actualizada y publicada el 19 de octubre de 2026 únicamente en Firebase Hosting. Dominio confirmado en Hosting: **https://radardecompraonline.com**. Para volver a publicar:

```powershell
npx -y firebase-tools@latest login
npm install
npm run build
npx -y firebase-tools@latest deploy --only hosting --project compraradar-20168
```

La dirección pública es **https://radardecompraonline.com** y el panel queda en **https://radardecompraonline.com/admin**. El dominio técnico de Firebase sigue disponible. Hosting sirve `dist/`, usa HTTPS y reescribe las rutas internas hacia `index.html`, de modo que se pueden recargar fichas y artículos directamente.

Para configurar o volver a desplegar también la seguridad y el proveedor Google:

```powershell
npx -y firebase-tools@latest deploy --only "auth,firestore:rules,hosting" --project compraradar-20168
```

Antes de publicar cambios de código, volvé a ejecutar `npm run build`. Los cambios de contenido guardados desde el panel no necesitan desplegar Hosting. El catálogo público puede conservar una copia durante **5 minutos** para reducir lecturas; la misma sesión administrativa invalida su caché al guardar.

## Spark, sin servicios pagos

Se mantiene el proyecto existente en su modalidad sin facturación. La implementación utiliza:

- **Firebase Hosting clásico**, para archivos estáticos y HTTPS.
- **Firebase Authentication con Google**, sin SMS.
- **Cloud Firestore Standard**, base `(default)` existente con `freeTier: true`.

No requiere Cloud Functions, Cloud Run, App Hosting, Cloud Storage, APIs de IA ni una tarjeta de pago. No se habilitó Blaze. Las cuotas gratuitas siguen aplicando y, al agotarse, el servicio puede limitarse; consultá el uso en Firebase Console y [los límites oficiales](https://firebase.google.com/pricing). No agregues una cuenta de facturación si querés conservar Spark.

Las consultas públicas leen como máximo 200 productos y 200 artículos, más un marcador de inicialización, y se reutilizan durante 5 minutos en el dispositivo. El panel también admite hasta **200 registros por sección** en esta versión. Para un catálogo mayor hace falta paginación; esta versión no intenta descargar colecciones sin límite.

## Verificaciones

### SEO y rastreo

La marca pública es **Radar de Compras Online** y el origen canónico es **https://radardecompraonline.com**. Los títulos, descripciones y encabezados se adaptan a cada categoría, ficha o artículo, sin cambiar los documentos de Firestore. El sitemap incluye las rutas públicas registradas y excluye `/admin` y las búsquedas; debe mantenerse al publicar o retirar contenido. No se ejecuta una lectura de Firestore durante la compilación.

El sitio sigue siendo una SPA: el HTML inicial contiene la estructura compartida y el contenido de fichas y artículos aparece al ejecutar JavaScript y cargar el catálogo público. La canónica se inserta una sola vez por página renderizada; el HTML compartido no declara incorrectamente la portada como canónica de todas las rutas. Las fichas y artículos esperan la primera carga antes de decidir si existen, para evitar un `noindex` transitorio. Las páginas inexistentes y las búsquedas reciben `noindex` tras el renderizado. `robots.txt` no sustituye la autenticación ni las reglas de acceso al panel.

No se incorporó prerenderizado ni SSR: sería un cambio de arquitectura separado. Los datos estructurados identifican solamente el sitio y su organización; no incluyen estrellas, opiniones, disponibilidad ni ofertas inventadas. Sigue pendiente enviar `https://radardecompraonline.com/sitemap.xml` desde Google Search Console y revisar allí URLs representativas con la herramienta de inspección. Las pruebas locales y de navegador no acreditan indexación ni posiciones en Google.

```powershell
npm test
npm run test:e2e
npm run test:firebase
```

- `npm test`: datos de ejemplo, búsqueda, filtros, orden, URLs, precios y escape del contenido editorial.
- `npm run test:e2e`: navegación y CRUD del panel con un adaptador Firebase simulado, en escritorio y celular. Las pruebas del panel no escriben en producción. Usa Microsoft Edge instalado; si necesitás Chromium, instalalo con `npx playwright install chromium` y quitá `channel: 'msedge'` de `playwright.config.js`.
- Playwright inicia el servidor de desarrollo en **5173** y compila e inicia la vista previa en **4175** si no estaban activos. Si ya tenés una vista previa abierta, ejecutá `npm run build` antes de las pruebas para que use el código actual.
- `npm run test:firebase`: integración real sin sesión. Comprueba lecturas publicadas y rechazo de lecturas privadas y escrituras anónimas. No crea documentos.

Las reglas fueron validadas con el servicio oficial de Firebase antes de desplegarse. Las pruebas de interfaz usan identidades simuladas; la primera sesión real de Google debe completarla el administrador.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for a public catalog because only published content is publicly readable and writes require the verified administrator's Google account. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

## Estructura

```text
src/main.js          Navegación e interfaz pública
src/admin.js         Panel privado y formularios CRUD
src/firebase.js      Google Auth y Firestore Lite
src/store.js         Caché pública y carga del catálogo
src/model.js         Esquemas, validación, búsqueda y filtros
src/seed.js          Productos y artículos de ejemplo
src/ui.js            Renderizado seguro y componentes compartidos
public/images/       Ilustraciones y archivos estáticos
public/sw.js         Service worker de la PWA
firestore.rules      Autorización y validación en el servidor
firebase.json        Hosting, Auth y Firestore
```

Los artículos se editan como texto con subtítulos `##`; no ejecutan HTML. No se incorporó analítica ni seguimiento propio de clics. El sitio no procesa pagos ni almacena datos de compradores. `Exportar JSON` permite descargar una copia del contenido desde el panel; los borrados son definitivos y requieren confirmación en la interfaz.

