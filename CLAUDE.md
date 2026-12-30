# Instrucciones del proyecto

App del viaje a Japón y Corea del Sur, agosto de 2027. Lee el
[README](README.md) para la estructura. Este fichero es el procedimiento de
re-planificación: **es lo que hay que seguir cuando Carlos pida "rehazme el
viaje teniendo en cuenta esos markdown"**.

Para cualquier cambio pedido por Carlos en este repositorio, publicar el
resultado en GitHub Pages sin pedir una confirmación adicional: validar,
crear el commit, hacer `git push origin main`, esperar al despliegue de Pages
y comprobar <https://crueda.github.io/viaje-japon-2027/> antes de darlo por
publicado. Las reglas de ingesta documental están en [AGENTS.md](AGENTS.md).

## Reglas que no se negocian

1. **`data/trip.json` es la única fuente de verdad del itinerario.** No existe
   ninguna otra copia editable. Nunca se edita `docs/index.html` a mano.
   Los preparativos llevan `due` (fecha objetivo ISO) y `priority` (`urgente`,
   `alta`, `media` o `baja`); la app los ordena por fecha y luego por prioridad.
   Si el plazo es un intervalo, `dueLabel` muestra el intervalo y `due` marca
   el comienzo para ordenarlo.
2. **Después de tocar `data/trip.json`, siempre `node scripts/build.mjs`**, y el
   `docs/` regenerado va en el mismo commit. GitHub Pages no compila nada.
3. **El parser de Markdown nunca rompe el build.** Si un Markdown de Drive llega
   raro, se avisa en el informe y se sigue. Si escribir en Drive pudiera romper
   algo, Carlos dejaría de escribir en Drive.
4. **Nada se presenta como confirmado si no lo está.** Precios, horarios de
   vuelo, importes de pases y requisitos de visado llevan `verify: true`.
5. **Los Markdown de Drive son deseos; el itinerario es una decisión.** Un deseo
   que no cabe va a `backlog` con el motivo escrito. No se fuerza.

## El ciclo de re-planificación

```bash
node scripts/sync-drive.mjs   # 1. Drive -> content/
node scripts/ingest.mjs       # 2. content/**/*.md -> data/wishlist.json
node scripts/build.mjs        # 3. -> docs/ y data/cobertura.md
```

4. **Leer `data/cobertura.md`** y resumirle a Carlos, antes de tocar nada:
   - qué deseos nuevos hay,
   - cuáles encajan y en qué día,
   - cuáles no encajan y por qué,
   - cuáles están en una ciudad que la ruta no toca (eso es una decisión de ruta,
     no un hueco que rellenar).
5. **Editar `data/trip.json`** con los criterios de encaje de abajo.
6. `node scripts/build.mjs` otra vez, commit con `data/` + `docs/`, y push.

Si la sincronización con Drive falla o no hay red, **se sigue con lo que haya en
`content/`, avisando explícitamente de que puede estar desactualizado.**

## Criterios para encajar un deseo en un día

- **Geografía**: deseos cercanos en el mismo día. No cruzar la ciudad dos veces.
- **Momento**: respetar la etiqueta `#cuando` (amanecer, mañana, tarde, noche).
- **El calor de agosto**: exteriores a primera hora y al atardecer; de 12:00 a
  16:00, interiores con aire acondicionado. Cada día lleva su campo `indoor`
  precisamente para esto. No es un adorno: es la diferencia entre cumplir el plan
  y abandonarlo a las 14:00 con 35 °C y humedad.
- **Carga diaria**: 3 o 4 hitos principales por día como máximo.
- **Días de traslado**: si el día ya tiene un vuelo o más de dos horas de tren,
  no más de uno o dos hitos ligeros.
- **Cierres**: comprobar el día de cierre semanal (muchos museos cierran lunes).
- **Si no cabe sin romper alguno de estos criterios**, va a `backlog` con el
  motivo. Nunca se aprieta un día para que entre todo.

## Qué no se toca al re-planificar

- Cualquier elemento con **`booked: true`** (ya reservado): no se cambia su fecha
  ni su hora. Si un deseo nuevo choca con él, se propone una alternativa.
- Los hoteles confirmados van en `lodging.bookings`, usando como clave la ciudad
  de `lodging.nights`. La ficha admite `booked`, `status`, `name`, `address`,
  `phone`, `bookingUrl` (ficha pública del hotel), `cancelUntil` (fecha ISO),
  `cancelUntilLabel` (plazo exacto con hora y zona, si consta),
  `cancellationPolicy` (si no hay plazo de cancelación), `checkIn`, `checkOut`
  `totalEur` (importe total de la reserva), `paymentStatus` (solo si consta)
  y `note`. Info → Gastos toma el importe de los hoteles de `totalEur`, el de los
  vuelos de `flights.bookedTotalEur` y los demás de `expenses.items`; no se
  duplican. Marcar `booked: true` solo cuando Carlos confirme la
  reserva y se hayan cotejado las fechas. No incluir localizadores, enlaces de
  gestión de reservas ni datos de pago en el repositorio público. El build
  comprueba también `data/`, `content/` y `sources/`; nunca versionar capturas
  de confirmación ni archivos privados aunque estén fuera de `docs/`.
- Los coches previstos van en `carRentals.items`: Nikko desde Ueno y Ogimi
  desde Naha el 20 de agosto. Tokashiki se visita en barco el 19, sin coche.
  Mantener `booked: false` hasta ver confirmación. Si se
  reservan, añadir `totalEur` y las condiciones de cancelación para que Info →
  Gastos y Coches las muestren. Guardar solo la ficha pública de la oficina,
  nunca localizadores, PIN ni enlaces de gestión.
- Cualquier elemento con **`locked: true`** (Carlos lo ha decidido y punto): se
  mantiene intacto y el resto se reorganiza a su alrededor.
- El periodo habitual de **Obon en agosto** puede elevar la demanda de trenes y
  alojamiento. Verificar el calendario y reservar con margen antes de cerrar
  los traslados por Kansai.

## Trazabilidad

- Un lugar que salga de un Markdown de Carlos lleva el campo `wish` con el id del
  deseo (`slug(ciudad)/slug(nombre)`, por ejemplo `tokio/senso-ji`). La app lo
  marca con el distintivo **«de tus notas»**, para que se distinga lo que pidió
  Carlos de lo que propuse yo.
- Un día puede además listar ids en `wishes: [...]` para que el informe de
  cobertura los cuente como programados sin depender del nombre.
- **Cada re-planificación se anota en `meta.revisions`** con fecha, resumen y
  motivo. La app lo muestra en Info → El viaje y sus revisiones, para que se sepa
  a qué versión del plan corresponde lo que se está leyendo.

## Comprobaciones antes de dar algo por bueno

```bash
node scripts/build.mjs && node scripts/build.mjs   # debe ser determinista
```

- El build valida los días (ids de 1 a N sin saltos, fechas consecutivas,
  primera y última coincidiendo con `meta.start`/`meta.end`, lugares con `q` o
  `url`). Si falla, dice el día concreto y no sobrescribe la salida anterior.
- Dos builds seguidos sin cambiar las entradas producen ficheros **byte a byte
  idénticos**. Si no, algo ha metido un reloj en la salida: arreglarlo.
- Los avisos no bloqueantes (una noche sin alojamiento, un deseo sin encajar)
  salen en `data/cobertura.md`. Revisarlos, no ignorarlos.

## Sobre el tono de los textos del itinerario

Los textos de `data/trip.json` los va a leer la familia en el móvil, cansada y
con calor. Van en español de España, en segunda persona del plural, directos y
sin marketing. Un consejo útil («el mejor momento del onsen es antes del
desayuno, con el baño vacío») vale más que tres adjetivos.
