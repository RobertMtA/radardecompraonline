import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { validateArticle } from '../src/model.js';
const inventory = JSON.parse(readFileSync('.local/editorial-inventory.json', 'utf8'));
const reviews = [
  {
    productId: 'freidora-yelmo-fr7309-5-litros-violeta',
    title: 'Yelmo FR7309: capacidad, controles y qué revisar antes de comprar',
    excerpt: 'Reseña documental de la freidora Yelmo FR7309: 5 litros, 1400 W y controles digitales. Qué informa el fabricante y qué falta evaluar en uso.',
    source: 'https://yelmo.com.ar/productos/freidora-por-aire-fr-7309/',
    body: `## Qué está documentado
La Yelmo FR7309, denominada FR-7309 en la ficha oficial, es una freidora por aire con capacidad declarada de 5 litros y potencia de 1400 W. Yelmo informa control táctil, ocho programas predefinidos, temporizador de 60 minutos y aviso sonoro al terminar. También describe una cubeta antiadherente con piezas desmontables. Son especificaciones del fabricante, no mediciones de Radar de Compras Online.

## Cómo leer la capacidad
El volumen declarado sirve para comparar modelos, pero no alcanza para determinar cuántas porciones de tu receta vas a preparar por tanda. Antes de elegir, pensá en los alimentos que cocinás y pedí las medidas útiles del recipiente si necesitás colocar un molde. No damos por comprobada la uniformidad de cocción ni el resultado de una carga completa.

## Programas y cuidados
Los programas no sustituyen la revisión de las indicaciones para cada preparación. Conviene consultar el manual para ajustar la receta y conocer el cuidado del recubrimiento. No comprobamos la facilidad de limpieza, la precisión de los controles ni la durabilidad de la cubeta.

## Antes de comprar
Verificá que la publicación corresponda al modelo FR7309, la variante de color ofrecida y los accesorios incluidos. Compará el espacio disponible con las dimensiones confirmadas por el vendedor. Revisá el importe final, el envío y las condiciones de garantía y devolución en el destino; no publicamos un precio nuevo en esta reseña.

## Fuente y alcance
Análisis editorial basado en la ficha oficial de Yelmo enlazada como fuente, consultada el 19 de octubre de 2026. No probamos físicamente el producto, no asignamos calificaciones y no afirmamos beneficios de salud ni porcentajes de ahorro. La ficha relacionada conserva su imagen y su enlace comercial; cuando está identificado como afiliado, puede generar una comisión sin costo adicional para vos.`,
  },
  {
    productId: 'freidora-atma-pro-fr60ar-65-litros-blanca',
    title: 'Atma Pro FR60AR: capacidad de 6,5 litros y panel digital',
    excerpt: 'Análisis documental de la Atma Pro FR60AR blanca: capacidad, controles y modelo exacto. Puntos a comprobar antes de elegir una freidora de aire.',
    source: 'https://www.atma.com.ar/product/94FR60ARWP',
    body: `## Modelo y especificaciones verificadas
El catálogo del sitio identifica este producto como Atma Pro FR60AR blanca de 6,5 litros. Para la variante blanca, la ficha oficial de Atma usa el código 94FR60ARWP y declara 6,5 litros, 1300 W, panel digital táctil, seis funciones preestablecidas y temperatura de hasta 220 °C. También informa un canasto removible con recubrimiento antiadherente y ausencia de ventana transparente. Estas características corresponden a esa variante; confirmá el código completo en la publicación antes de comprar.

## Capacidad y controles: cómo compararlos
El volumen nominal es una referencia, no una garantía de porciones ni de resultado. Para decidir, pedí las medidas útiles del canasto y contrastalas con las preparaciones que querés hacer. La cantidad de programas tampoco demuestra por sí sola una cocción más precisa o rápida. No medimos tiempos, consumo ni uniformidad de temperatura.

## Qué revisar en la publicación
No confundas la versión digital FR60AR con las variantes de control manual de nombre parecido. Solicitá confirmación del modelo, los accesorios y las instrucciones incluidas. Revisá las dimensiones del aparato y el espacio de instalación que exige su manual. La comodidad del panel, la facilidad de limpieza y el desgaste del recubrimiento requieren una evaluación de uso que no realizamos.

## Condiciones de compra
Consultá el precio final con envío y las condiciones de garantía y devolución vigentes en Mercado Libre. Esta reseña no actualiza el precio de la ficha ni asegura disponibilidad o descuentos. La compra se completa en el sitio de destino, mediante el enlace que ya tiene el producto.

## Fuente y alcance
Reseña documental de Radar de Compras Online basada en la ficha oficial de Atma para 94FR60ARWP, consultada el 19 de octubre de 2026. No probamos físicamente la freidora ni publicamos estrellas, testimonios o beneficios de salud. El producto relacionado mantiene su imagen y enlace de afiliado; una compra mediante ese enlace puede generar una comisión sin costo adicional para vos.`,
  },
  {
    productId: 'taladro-bosch-gsr-1000-smart-con-maletin',
    title: 'Bosch GSR 1000 Smart: batería, torque y contenido del maletín',
    excerpt: 'Reseña documental del Bosch GSR 1000 Smart: datos de la herramienta y qué confirmar sobre accesorios, materiales y variante antes de comprar.',
    source: 'https://www.bosch-professional.com/ar/es/products/gsr-1000-06019F40H2',
    body: `## Qué informa Bosch
La ficha argentina de Bosch Professional identifica al GSR 1000 como taladro atornillador inalámbrico y ofrece el manual del GSR 1000 SMART. Declara batería de iones de litio de 10,8 V, torque de 6 Nm en aplicación blanda y 15 Nm en aplicación dura, y peso con batería de 0,93 kg. Son datos publicados por el fabricante, no resultados de un ensayo propio.

## Torque y tareas previstas
Antes de elegir, definí si necesitás principalmente atornillar o perforar y en qué materiales. Las cifras de torque no bastan para concluir cómo se comportará con un tornillo o una mecha determinados. Consultá el manual para los usos y límites del modelo exacto. No presentamos esta herramienta como solución universal ni atribuimos una función de percusión a partir de su nombre.

## El maletín no define todos los accesorios
La ficha de Radar de Compras Online corresponde a una publicación con maletín. Confirmá con el vendedor qué incluye ese conjunto: herramienta, cargador y accesorios, con sus referencias. No damos por incluidos juegos de puntas, mechas o baterías adicionales por aparecer en una foto o en otro kit. Bosch permite distinguir variantes mediante su número de pedido; comparalo con el de la unidad ofrecida.

## Lo que no evaluamos en uso
No medimos autonomía, tiempo de carga, precisión del portabrocas ni desempeño bajo carga. Tampoco probamos la ergonomía o la resistencia del maletín. Si esos puntos son decisivos para tu trabajo, pedí información específica y revisá las condiciones de garantía y devolución antes de pagar.

## Fuente y compra
Análisis documental de Radar de Compras Online basado en la ficha argentina de Bosch Professional enlazada como fuente, consultada el 19 de octubre de 2026. No probamos físicamente el producto ni asignamos calificaciones. El precio, las fotos y el enlace de afiliado de la ficha se conservan; confirmá el importe final y las condiciones en Mercado Libre. Podemos recibir una comisión por una compra mediante ese enlace, sin costo adicional para vos.`,
  },
];
const missing = inventory.products.filter(p => p.published && !inventory.articles.some(a => a.type === 'resena' && a.productId === p.id));
assert.deepEqual(new Set(reviews.map(a => a.productId)), new Set(missing.map(p => p.id)));
const records = reviews.map(review => {
  const product = inventory.products.find(p => p.id === review.productId);
  const value = { ...review, id: `${product.id}-resena`, type: 'resena', category: product.category, image: product.image, imageAlt: product.imageAlt, published: true, example: false, updatedAt: Date.now() };
  assert.equal(validateArticle(value), '', value.id);
  assert.ok(!inventory.articles.some(a => a.id === value.id));
  return value;
});
writeFileSync('.local/editorial-new-reviews.json', JSON.stringify(records, null, 2));
writeFileSync('.local/editorial-new-reviews.md', records.map(a => `# ${a.title}\n\nDocumento: articles/${a.id}\n\nFuente: ${a.source}\n\n${a.body}\n`).join('\n---\n\n'));
console.log(`${records.length} reseñas validadas; cubren todos los productos sin reseña. Imágenes heredadas sin cambios.`);
