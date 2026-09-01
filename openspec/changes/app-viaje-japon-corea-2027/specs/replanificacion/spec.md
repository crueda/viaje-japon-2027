## ADDED Requirements

### Requirement: Ciclo de re-planificación repetible

Cuando Carlos pida "rehazme el viaje con los markdown nuevos", SHALL ejecutarse
este ciclo, en este orden:

1. `node scripts/sync-drive.mjs` — traer la carpeta de Drive a `content/`
2. `node scripts/ingest.mjs` — parsear a `data/wishlist.json`
3. `node scripts/build.mjs` — generar `docs/index.html` y `data/cobertura.md`
4. Revisar `data/cobertura.md` y proponer los cambios de itinerario
5. Editar `data/trip.json`
6. `node scripts/build.mjs` de nuevo y publicar

#### Scenario: Petición de re-planificación
- **WHEN** Carlos pide rehacer el viaje con la información nueva de Drive
- **THEN** se ejecutan los pasos 1 a 3
- **AND** se resumen los deseos nuevos y los que no encajan antes de tocar el itinerario

#### Scenario: Drive no accesible
- **WHEN** la sincronización falla o no hay red
- **THEN** el ciclo continúa con el contenido que ya haya en `content/`
- **AND** se avisa explícitamente de que se está trabajando con una copia posiblemente desactualizada

### Requirement: Preservación de lo decidido

La re-planificación SHALL preservar todo elemento marcado como `locked: true` o
que tenga una reserva asociada (`booked: true`).

#### Scenario: Vuelo o alojamiento ya reservado
- **WHEN** un día contiene un elemento con `booked: true`
- **THEN** la re-planificación no cambia su fecha ni su hora
- **AND** si un deseo nuevo entra en conflicto con él, se propone una alternativa en lugar de desplazarlo

#### Scenario: Decisión bloqueada por Carlos
- **WHEN** un día o una actividad lleva `locked: true`
- **THEN** se mantiene intacta y el resto del plan se reorganiza a su alrededor

### Requirement: Criterios de encaje de un deseo

Al asignar un deseo a un día, SHALL aplicarse estos criterios:

- **Geografía**: agrupar deseos cercanos en el mismo día; evitar cruzar la ciudad
- **Momento**: respetar la etiqueta `#cuando` (amanecer, mañana, tarde, noche)
- **Calor de julio**: exteriores a primera hora y al atardecer; interiores con
  aire acondicionado en la franja de 12:00 a 16:00
- **Carga diaria**: como máximo entre 3 y 4 hitos principales por día
- **Días de traslado**: no programar hitos exigentes el día de un vuelo o de un
  trayecto largo en tren
- **Cierres**: comprobar el día de cierre semanal de museos (muchos cierran lunes)

#### Scenario: Deseo de exterior en franja de calor
- **WHEN** un deseo es al aire libre y el único hueco disponible es de 12:00 a 16:00
- **THEN** se propone moverlo a primera hora o al atardecer
- **AND** si no es posible, se avisa del riesgo por calor

#### Scenario: Día de traslado sobrecargado
- **WHEN** un día ya incluye un vuelo o un trayecto de más de dos horas
- **THEN** no se le añaden más de uno o dos hitos ligeros

#### Scenario: Deseo sin hueco viable
- **WHEN** un deseo no cabe sin romper otro criterio
- **THEN** pasa a la lista de reserva del itinerario con el motivo, en lugar de forzarse

### Requirement: Trazabilidad del origen de cada elemento

Todo elemento del itinerario que provenga de un Markdown de Carlos SHALL
conservar la referencia a su deseo de origen.

#### Scenario: Origen visible
- **WHEN** un lugar del itinerario procede de `content/ciudades/tokio.md`
- **THEN** lleva el `id` del deseo correspondiente
- **AND** la app lo marca con un distintivo de "de tus notas", para distinguir lo que pidió Carlos de lo que propuso el asistente

### Requirement: Registro de cambios del itinerario

Cada re-planificación SHALL anotarse en `data/trip.json` bajo `meta.revisions`
con fecha, resumen y motivo.

#### Scenario: Nueva revisión
- **WHEN** se completa una re-planificación
- **THEN** se añade una entrada con la fecha, qué cambió y por qué
- **AND** la app la muestra en la sección Info, para que se sepa a qué versión del plan corresponde lo que se está leyendo
