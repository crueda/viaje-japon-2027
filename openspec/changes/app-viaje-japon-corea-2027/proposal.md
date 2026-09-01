## Why

Carlos viaja con su familia (Angelica, Bruno y Sara) a Japón y Corea del Sur
del **1 al 25 de julio de 2027** (25 días). Necesita, igual que en el viaje de
Italia 2026, una app web que lleve en el móvil durante el viaje: itinerario día
a día, lugares con enlace directo a mapas, alojamientos, vuelos y toda la
información práctica, funcionando **sin conexión** y sin depender de ninguna app
de terceros.

Además, el viaje **está por definir**. Carlos irá volcando en una carpeta
compartida de Google Drive ficheros Markdown con lo que quiere ver en cada
ciudad, y pedirá periódicamente *"rehazme el viaje teniendo en cuenta esos
markdown"*. Eso obliga a que la app no sea un HTML escrito a mano, sino un
artefacto **generado a partir de datos**, con un contrato explícito de cómo se
escriben esos Markdown y un proceso repetible de re-planificación.

Por último, Japón y Corea usan yen y won: hace falta una **herramienta de cambio
integrada** (partiendo del conversor EUR/JPY que Carlos ya tiene) porque es lo
que más se consulta sobre el terreno.

## What Changes

- Se crea el **modelo de datos del viaje** (`data/trip.json`): días, ciudades,
  alojamientos, vuelos, transporte, presupuesto e información práctica.
- Se crea una **primera versión completa del itinerario** de 25 días con la ruta
  pedida (Madrid → Tokio 4d, Nikko 1d, Hakone 1d, Osaka, Nara, Miyajima,
  Okinawa 2d, Seúl 4d → Madrid) más las adiciones razonadas del asistente
  (Kioto, Himeji, Hiroshima y el festival Gion Matsuri, que cae dentro de las
  fechas del viaje).
- Se crea la **app web** (`src/app.template.html` → `docs/index.html`): 5
  pestañas (Hoy, Días, Ruta, Cambio, Info), tema claro/oscuro, mobile-first,
  autocontenida y offline.
- Se integra el **conversor de divisas** ampliado a EUR ↔ JPY ↔ KRW con tipo de
  cambio del BCE, caché offline y tabla de referencia rápida.
- Se define el **contrato de ingesta Markdown** (`content/README.md`) y el
  parser que convierte esos Markdown en un inventario normalizado de deseos.
- Se define el **flujo de re-planificación**: sincronizar Drive → parsear →
  informe de deseos sin encajar → actualizar itinerario → rebuild → publicar.
- Se publica en **GitHub Pages** desde `/docs`.

## Capabilities

### New Capabilities
- `modelo-viaje`: estructura de datos del viaje (días, ciudades, alojamientos,
  vuelos, información práctica) y reglas de validación.
- `app-viaje`: la aplicación web offline-first: navegación, vista de días, ruta,
  información práctica, tema y persistencia local.
- `conversor-divisas`: herramienta de cambio EUR/JPY/KRW con tipo del BCE,
  caché offline y referencia rápida.
- `ingesta-markdown`: contrato de escritura de los Markdown de Drive, su parseo
  a inventario de deseos y el informe de cobertura.
- `replanificacion`: proceso repetible para regenerar el itinerario a partir de
  los deseos nuevos sin perder lo ya decidido ni lo ya reservado.
- `publicacion`: build determinista y despliegue en GitHub Pages.

### Modified Capabilities
- (ninguna: es el primer cambio del proyecto)

## Impact

- **Nuevo**: `data/trip.json`, `src/app.template.html`, `scripts/build.mjs`,
  `scripts/ingest.mjs`, `scripts/sync-drive.mjs`, `content/**`, `docs/**`,
  `README.md`, `CLAUDE.md`.
- **Dependencias**: ninguna en runtime. Node >= 20 solo para el build (usa
  únicamente la librería estándar).
- **Servicios externos**: API de tipos de cambio del BCE (`data-api.ecb.europa.eu`)
  en tiempo de ejecución, con degradación a caché y a valor fijo. Google Drive
  (carpeta pública) en tiempo de sincronización.
- **Riesgo asumido**: todos los datos operativos son referencias de 2026 para un
  viaje de 2027; la app los marca explícitamente como "verificar".
