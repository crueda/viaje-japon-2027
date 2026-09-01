## Contexto

La app anterior (Italia 2026) era un HTML de 200 KB con el itinerario escrito a
mano *y además* duplicado en un objeto JS al final del fichero. Funcionó, pero
no se puede re-planificar: cualquier cambio obliga a editar el mismo contenido
en dos sitios. Como este viaje **nace indefinido** y se va a re-planificar
muchas veces a partir de los Markdown de Drive, el diseño gira alrededor de
separar datos de presentación.

## Decisiones

### D1 — Un único fichero publicado, generado desde datos

`docs/index.html` es autocontenido (CSS + JS + datos embebidos, sin peticiones
de red para cargar la app) pero **generado**:

```
data/trip.json ─┐
content/**.md ──┼─> scripts/build.mjs ─> docs/index.html
src/app.template.html ─┘
```

*Por qué autocontenido*: en el viaje habrá roaming malo, aviones y metros sin
cobertura. La app debe abrir siempre. Un `fetch('trip.json')` la rompería
offline y complicaría el "añadir a pantalla de inicio".

*Por qué generado*: el itinerario cambia constantemente; escribir a mano el
HTML de 25 días es insostenible y genera incoherencias entre pestañas (la vista
de Días, la Ruta y los Alojamientos deben contar lo mismo).

La plantilla marca el punto de inyección con centinelas y el build sustituye
todo lo que haya entre ellos:

```html
/* @@TRIP_DATA_START@@ */
const TRIP = {};
/* @@TRIP_DATA_END@@ */
```

**Alternativa descartada**: un generador de sitios estáticos (Astro, Eleventy).
Aporta dependencias, `node_modules` y un ciclo de vida que no se sostiene solo
durante 11 meses hasta el viaje. El build es ~200 líneas de Node estándar.

### D2 — Renderizado en cliente desde `TRIP`

La plantilla no lleva el markup de los 25 días: lleva funciones de render que lo
construyen en `DOMContentLoaded` a partir de `TRIP`. Así el fichero publicado
queda en decenas de KB en vez de cientos, y no hay markup duplicado que se
desincronice.

### D3 — El Markdown de Drive es la entrada, no la fuente de verdad

Los `.md` de Carlos son **deseos**: "quiero ver esto". El itinerario
(`data/trip.json`) es una **decisión**: "esto se ve el día 9 por la mañana".
Mezclarlos sería un error: un deseo puede no encajar, puede ir a la lista de
reserva, o puede desplazar a otro.

El flujo es por tanto:

1. `scripts/sync-drive.mjs` baja la carpeta de Drive a `content/`.
2. `scripts/ingest.mjs` parsea `content/**/*.md` a `data/wishlist.json`
   (inventario normalizado con id estable por deseo).
3. El build cruza inventario e itinerario y emite un **informe de cobertura**:
   qué deseos están ya programados, cuáles no, y en qué días hay hueco.
4. Claude usa ese informe para reescribir `data/trip.json` (ver `replanificacion`).
5. Rebuild y publicación.

El paso 4 es deliberadamente humano/asistido, no automático: encajar "quiero ver
el mercado de pescado" en un día concreto requiere criterio (horarios, geografía,
calor de julio, energía de la familia) que un parser no tiene.

### D4 — Contrato Markdown legible por personas

Carlos escribe en Drive desde el móvil. El formato no puede ser YAML anidado.
Se elige: front-matter mínimo + listas con etiquetas inline `#clave: valor`.

```markdown
---
ciudad: Tokio
pais: jp
---

## Imprescindibles
- **Senso-ji** — el templo más antiguo de Tokio #mapa: Senso-ji Asakusa #cuando: mañana temprano #duracion: 1h30
```

Reglas del parser: tolerante por diseño. Un fichero sin front-matter deduce la
ciudad del nombre del fichero; una línea sin etiquetas es un deseo válido sin
metadatos; un `##` desconocido se clasifica como `otros`. **Nunca falla el
build por un Markdown mal escrito**: acumula avisos en el informe. Si el build
fuese frágil, Carlos dejaría de escribir en Drive.

Cada deseo recibe un `id` estable = `slug(ciudad)/slug(nombre)`, para que el
itinerario pueda referenciarlo (`wish: "tokio/senso-ji"`) y el informe de
cobertura sea fiable entre ejecuciones.

### D5 — Conversor: BCE, caché y degradación en tres niveles

Se reutiliza el conversor EUR/JPY existente y se amplía a KRW. Una sola llamada
cubre ambas divisas:

```
https://data-api.ecb.europa.eu/service/data/EXR/D.JPY+KRW.EUR.SP00.A?format=csvdata&lastNObservations=1
```

Degradación: **red** → **`localStorage`** (último tipo bueno, con su fecha) →
**valor fijo compilado** en el build. El estado se muestra siempre ("Al día" /
"Guardado" / "Sin conexión") porque un tipo de cambio silenciosamente viejo es
peor que uno etiquetado como viejo.

Se añade una **tabla de referencia rápida** (100 ¥, 500 ¥, 1.000 ¥ … → €) que
es lo que de verdad se usa en una tienda, sin teclear.

*Nota*: el BCE publica tipos de referencia diarios, no el tipo de la tarjeta.
La app lo dice explícitamente para no crear expectativas.

### D6 — Ruta sin retrocesos, y el calor de julio como criterio de diseño

La ruta se ordena geográficamente de este a oeste y luego al sur, sin volver
atrás: Tokio → Nikko → Hakone → Kioto → Himeji → Hiroshima/Miyajima → Osaka →
Okinawa → Seúl → Madrid. El vuelo de vuelta sale de Seúl, como pidió Carlos.

Julio en Japón son 30–35 °C con humedad muy alta. El itinerario asume una
estructura diaria de **madrugar / mediodía a cubierto / tarde-noche fuera**, y
cada día lleva marcada la actividad de interior disponible. Esto no es un
adorno: es la diferencia entre cumplir el plan y abandonarlo a las 14:00.

### D7 — Kioto y Gion Matsuri: adiciones argumentadas

Carlos no incluyó Kioto. Se añade porque un viaje de 25 días a Japón sin Kioto
deja fuera el núcleo del país, y porque Nara y Himeji (que sí pidió) son
excursiones naturales desde el eje Kioto–Osaka.

Además, el **Gion Matsuri** (el mayor festival de Japón) cae exactamente en las
fechas: noches de Yoiyama el 14–16 de julio y el gran desfile Yamaboko Junko el
sábado 17. El bloque de Kansai se estructura para pillarlo, con **base en Osaka**
y no en Kioto: durante el festival el alojamiento en Kioto se agota y se
multiplica de precio, y Osaka está a 30 minutos de tren.

### D8 — Todo dato operativo va marcado como "verificar"

Precios, horarios de vuelo, importes de pases y requisitos de visado son
referencias de 2026 para un viaje de julio de 2027. El modelo de datos incluye
un campo de aviso y la app renderiza esos valores con una marca visible, para
que nadie construya un presupuesto sobre cifras caducadas.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El vuelo directo Naha → Incheon es estacional y puede no existir en 2027 | Documentada la alternativa vía Fukuoka o Tokio; marcado como punto a verificar en cuanto se abran ventas |
| K-ETA: la exención para España es temporal y se renueva por periodos | Checklist de documentos con fecha de revisión; verificar 6 meses antes |
| Temporada de tifones en Okinawa en julio | Seguro de viaje y colchón; Okinawa va antes de Seúl, no antes del vuelo de vuelta |
| Alojamiento en Kansai durante Gion Matsuri | Base en Osaka; reservar con mucha antelación |
| Los Markdown de Drive llegan en formato imprevisto | Parser tolerante que avisa en vez de fallar (D4) |
| El vuelo de vuelta desde Seúl obliga a que el equipaje viaje 25 días | Aviso en la sección de equipaje: comprar al final, no en Tokio |
