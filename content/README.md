# Cómo escribir tus notas de viaje

Esta carpeta es un **espejo** de las notas del viaje en Google Drive. Solo se
sincronizan notas que puedan ser públicas: evita códigos de reserva, PIN, datos
de pago, documentos personales y enlaces para gestionar reservas.

Tú escribes en Drive. `node scripts/sync-drive.mjs` lo trae aquí, y a partir de
aquí se re-planifica el viaje. **No hace falta que sigas el formato al pie de la
letra**: el parser es tolerante y, si algo no lo entiende, lo avisa en el
informe pero no rompe nada. Cuanto más te ajustes al formato, menos tendré que
adivinar.

## Lo mínimo que funciona

Un fichero por ciudad, con el nombre de la ciudad, y una lista de cosas:

```markdown
# Tokio

- Senso-ji
- El cruce de Shibuya
- Un mercado de pescado
```

Con eso ya puedo trabajar. Todo lo demás es para afinar.

## El formato completo

````markdown
---
ciudad: Tokio
pais: jp
prioridad: alta
---

## Imprescindibles
- **Senso-ji** — el templo más antiguo de Tokio #mapa: Senso-ji Asakusa #cuando: mañana temprano #duracion: 1h30
- **Tokyo Skytree** — mirador de la ciudad #reserva: consultar disponibilidad #precio: verificar #cuando: atardecer

## Si sobra tiempo
- **Museo Ghibli** — #reserva: sorteo el mes anterior #con: Sara

## Comer
- **Ichiran Shinjuku** — ramen en cabina individual #mapa: Ichiran Shinjuku

## Compras
- Papelería japonesa en Itoya (Ginza)

## Notas
Texto libre. Todo lo que escribas aquí lo leo, aunque no sea una lista.
````

### Front-matter (opcional)

| Clave | Para qué |
|---|---|
| `ciudad` | Nombre de la ciudad. Si no está, se deduce del nombre del fichero |
| `pais` | `jp` (Japón) o `kr` (Corea) |
| `prioridad` | `alta`, `media` o `baja`, para toda la ciudad |

### Secciones reconocidas

`Imprescindibles`, `Si sobra tiempo`, `Comer`, `Compras`, `Barrios`,
`Con los chicos`, `Notas`. Cualquier otro encabezado se acepta y va a `otros`.

### Etiquetas dentro de una línea

Se escriben al final, en cualquier orden: `#clave: valor`.

| Etiqueta | Para qué | Ejemplo |
|---|---|---|
| `#mapa` | Qué buscar en el mapa (mejor que la dirección) | `#mapa: Fushimi Inari Taisha` |
| `#url` | Enlace directo, si tienes uno bueno | `#url: https://...` |
| `#cuando` | Momento del día | `#cuando: amanecer` · `mañana` · `tarde` · `noche` |
| `#duracion` | Cuánto lleva | `#duracion: 2h` |
| `#precio` | Lo que cuesta | `#precio: 2500 JPY` |
| `#reserva` | Si hay que reservar | `#reserva: sí, 1 mes antes` |
| `#con` | Quién lo quiere, si es de alguien en concreto | `#con: Sara` |
| `#prioridad` | Solo para ese sitio | `#prioridad: alta` |

## Qué pasa después

1. `node scripts/sync-drive.mjs` — baja lo de Drive a `content/`
2. `node scripts/ingest.mjs` — lo convierte en `data/wishlist.json`
3. `node scripts/build.mjs` — genera la app y `data/cobertura.md`
4. Yo leo `data/cobertura.md`, te digo qué encaja y qué no, y reordeno el viaje
5. Se regenera la app y se publica

**Tus notas son deseos, no el itinerario.** El itinerario vive en
`data/trip.json` y se decide con criterio: geografía, horarios de cierre, el
calor de agosto y no meter cuatro cosas en un día de vuelo. Si un deseo no cabe,
va a la lista de reserva con el motivo, no se fuerza.

## Un truco que ayuda mucho

Marca lo que es **imprescindible** de verdad. Si todo es imprescindible, no
puedo priorizar cuando haya que elegir — y en agosto, con calor y humedad, habrá
que elegir.
