# Viaje a Japón y Corea del Sur · agosto de 2027

App web con el itinerario día a día, para llevar en el móvil durante el viaje.
Abre sin conexión, se añade a la pantalla de inicio y no depende de ninguna app
de terceros.

**La app:** <https://crueda.github.io/viaje-japon-2027/>

Carlos, Angelica y Sara · 23 días · del 4 al 26 de agosto de 2027
(vuelos internacionales reservados; vuelos internos pendientes; siete alojamientos documentados).

Ruta actual: Tokio (con Nikko) → Kamakura (noche en Ofuna; Enoshima opcional) →
Hakone → Osaka (Nara; Himeji opcional) → Kioto → Okinawa → Seúl. Hiroshima y Miyajima
quedan fuera del recorrido principal.

---

## Lo importante en una frase

El HTML publicado es un **fichero generado**. No se edita a mano: se edita
`data/trip.json` y se vuelve a lanzar el build.

```
data/trip.json ─────────┐
data/wishlist.json ─────┼─> scripts/build.mjs ─> docs/index.html
src/app.template.html ──┘                     └> data/cobertura.md
```

## Cómo se usa

Hace falta **Node 20 o superior**. No hay dependencias: ni `npm install`, ni
`node_modules`, ni nada que se rompa en once meses.

```bash
node scripts/sync-drive.mjs   # trae la carpeta de Drive a content/   (opcional)
node scripts/ingest.mjs       # content/**/*.md  ->  data/wishlist.json
node scripts/build.mjs        # genera docs/ y data/cobertura.md
```

Para cambiar el viaje, edita `data/trip.json` y lanza `node scripts/build.mjs`.
El build **valida antes de escribir**: si los días tienen huecos, las fechas no
encajan, un lugar no tiene enlace a mapa o detecta datos privados en los datos
públicos, falla sin tocar el `docs/index.html` anterior.

## Qué hay en cada carpeta

| Carpeta | Qué es |
|---|---|
| `data/trip.json` | **La fuente de verdad.** El itinerario decidido: 23 días, ciudades, vuelos, alojamiento, presupuesto, cultura, equipaje y compras |
| `data/wishlist.json` | Generado. Inventario de deseos sacado de los Markdown de Drive |
| `data/cobertura.md` | Generado. Qué deseos están programados, cuáles no encajan y en qué días hay hueco |
| `content/` | Espejo de la carpeta de Drive. `content/README.md` explica cómo escribir ahí |
| `src/app.template.html` | La app: CSS, JS y funciones de render. Sin itinerario dentro |
| `scripts/` | `sync-drive.mjs`, `ingest.mjs`, `build.mjs` |
| `docs/` | **Generado.** Lo que sirve GitHub Pages. No editar |
| `sources/` | Material de partida sin reservas personales: el conversor EUR/JPY original |
| `openspec/` | La propuesta, el diseño y las especificaciones del proyecto |

## Cómo se re-planifica el viaje

Carlos escribe en la carpeta privada de Drive
lo que quiere ver en cada ciudad, y pide "rehazme el viaje con esos markdown".
El ciclo está en [CLAUDE.md](CLAUDE.md).

La idea de fondo: **los Markdown de Drive son deseos, `data/trip.json` es una
decisión.** Un deseo puede no caber, puede irse a la lista de reserva o puede
desplazar a otro; encajarlo requiere criterio (geografía, horarios de cierre, el
calor de agosto, la energía de la familia) y por eso ese paso no es automático.

## La app

Siete pestañas principales: **Días** (los 23, uno a uno), **Calendario** (cada
noche coloreada por ciudad, con el hotel del día), **Ruta**, **Vuelos**,
**Alojamientos** (reservas, cancelación, Booking y Maps), **Cambio** e **Info**.
La cuenta atrás aparece en la cabecera. Dentro de Info están **Viaje**
(preparativos, transporte y otros datos), **Coches**, **Gastos**, **Compras** y **Salud**.

Detalles que importan sobre el terreno:

- **Abre sin cobertura.** Los datos van embebidos en el HTML y un service worker
  cachea el armazón. Sin metro, sin avión, sin roaming: abre.
- **Avisa de nuevas versiones.** Al abrir la app y periódicamente al volver con conexión,
  comprueba si hay una versión publicada y muestra un botón **Actualizar**. En
  Info → Viaje también se puede comprobar manualmente.
- **El tipo de cambio degrada en tres niveles**: red (BCE) → último tipo guardado
  → valor compilado en el build. El estado se ve siempre («Al día», «Guardado»,
  «Sin conexión»), porque un tipo viejo en silencio es peor que uno etiquetado.
- **En Corea, Naver.** Google Maps tiene la navegación restringida en Corea del
  Sur, así que los lugares coreanos llevan también enlace a Naver Maps.
- **Todo dato operativo lleva marca de «verificar»**: precios, horarios de vuelo,
  importes de pases y requisitos de visado son referencias de 2026 para un viaje
  de 2027.
- **Sobrevive sin `localStorage`.** Si el navegador no deja guardar (Safari
  privado, ajustes restrictivos), la app funciona y lo avisa.
- **Datos del seguro en el dispositivo.** Info → Salud muestra teléfonos
  de emergencia y permite apuntar aseguradora, póliza, teléfono e instrucciones.
  Esos campos se guardan solo en el navegador; no se publican ni se sincronizan.
- **Compras personales.** En Info → Compras se pueden añadir y quitar artículos
  propios, además de marcarlos en la checklist. Se guardan solo en el navegador
  donde se escriben; no aparecen en los demás móviles.
- **Alojamientos del viaje.** La pestaña Alojamientos muestra las seis estancias
  con el estado documentado y el límite de cancelación cuando conste. Las
  reservas confirmadas se añaden a `lodging.bookings` en `data/trip.json`, con
  hotel, dirección, fechas, enlace público de Booking y condiciones de cancelación.
  El calendario muestra la ciudad donde se duerme cada noche y enlaza al hotel
  de la reserva. Los localizadores, PIN, enlaces de gestión y capturas completas
  se guardan fuera del repositorio. Incluso los archivos fuera de `docs/` y el
  historial de Git pueden consultarse en un repositorio público.
- **Gastos documentados.** Info → Gastos suma el importe real de los vuelos
  internacionales desde `flights.bookedTotalEur`, el de cada hotel desde
  `lodging.bookings[ciudad].totalEur`, el de los coches reservados desde
  `carRentals.items[].totalEur` y otros gastos desde `expenses.items`.
  Un importe reservado no se presenta como pagado si no consta.
- **Coches por reservar.** Info → Coches muestra el día de Nikko desde Ueno y
  el de Ogimi desde Naha el 20 de agosto, con el estado, las oficinas candidatas, mapas y la
  ruta en coche. La sucursal de Ueno aún debe identificarse; en Naha se propone
  ORIX Loisir Hotel Counter, cuya ficha oficial hay que comprobar para 2027.
- **Okinawa, 18–21 de agosto.** Llegada y Naha el 18, barco a Tokashiki y playa
  Aharen el 19, Ogimi en coche el 20 y vuelo a Seúl el 21. El barco, los vuelos
  internos y las visitas que requieren reserva siguen pendientes de confirmar.

## Publicación

GitHub Pages sirve `/docs` de la rama `main`. `docs/.nojekyll` está para que
GitHub no procese nada. Como no hay compilación en el servidor, **el
`docs/index.html` generado se versiona**: cada commit que cambie `data/trip.json`
debe incluir el `docs/` regenerado. `docs/version.txt` lleva la versión que la
app consulta sin usar caché para detectar actualizaciones.

## Pendiente de Carlos

- Reservar los vuelos internos y los dos coches, e incorporar los datos de las reservas de alojamiento ya hechas; los vuelos internacionales ya están reservados.
- Volcar en Drive los Markdown por ciudad para la primera re-planificación.
- Decidir sobre las sugerencias abiertas (Kamakura/Enoshima, Himeji, tercera
  noche en Okinawa, Takayama) — están en la app, en Info → Decisiones pendientes.
- Verificar precios, disponibilidad de vuelos y requisitos de entrada para
  agosto de 2027 antes de reservar.
