## ADDED Requirements

### Requirement: Fuente de verdad única del itinerario

El itinerario del viaje SHALL residir exclusivamente en `data/trip.json`. Ningún
otro fichero del repositorio SHALL contener una copia editable del itinerario.

#### Scenario: El itinerario se edita en un solo sitio
- **WHEN** se cambia el plan de un día (título, actividades, lugares, alojamiento)
- **THEN** el cambio se hace únicamente en `data/trip.json`
- **AND** las pestañas Hoy, Días y Ruta de la app reflejan el mismo cambio tras el build, sin edición adicional

#### Scenario: El HTML publicado es un artefacto generado
- **WHEN** alguien intenta editar `docs/index.html` a mano
- **THEN** el propio fichero avisa en una cabecera que es generado y que los cambios se perderán en el siguiente build

### Requirement: Estructura de un día

Cada día del viaje SHALL tener: `id` (entero consecutivo desde 1), `date`
(ISO `YYYY-MM-DD`), `emoji`, `title`, `location`, `country` (`jp` | `kr` | `es`),
`sleep` y `sleepDetail`. Los campos `type`, `activities`, `places`, `food`,
`note`, `indoor` y `wishes` SHALL ser opcionales.

#### Scenario: Días consecutivos y sin huecos
- **WHEN** se ejecuta el build
- **THEN** se verifica que los `id` van de 1 a N sin saltos
- **AND** que cada `date` es exactamente un día posterior a la del día anterior
- **AND** que la primera y la última fecha coinciden con `meta.start` y `meta.end`
- **AND** si alguna comprobación falla, el build termina con error y explica qué día lo rompe

#### Scenario: Cada noche tiene alojamiento asignado
- **WHEN** se ejecuta el build
- **THEN** todo día excepto el último SHALL tener `sleep` no vacío
- **AND** si falta, el build lo reporta como aviso en el informe de cobertura

### Requirement: Lugares con enlace a mapa

Todo lugar SHALL tener `name` y, o bien `q` (consulta de búsqueda para Google
Maps), o bien `url` (enlace directo). La app SHALL construir el enlace a partir
de `q` cuando no haya `url`.

#### Scenario: Lugar con consulta de búsqueda
- **WHEN** un lugar define `q: "Senso-ji Asakusa"`
- **THEN** la app enlaza a `https://www.google.com/maps/search/?api=1&query=Senso-ji%20Asakusa`

#### Scenario: Lugar con enlace propio
- **WHEN** un lugar define `url`
- **THEN** la app usa ese enlace tal cual e ignora `q`

#### Scenario: Corea usa mapas coreanos
- **WHEN** un lugar pertenece a un día con `country: "kr"`
- **THEN** la app ofrece además un enlace a Naver Maps, porque Google Maps tiene
  la navegación restringida en Corea del Sur

### Requirement: Marcado explícito de datos no verificados

Todo dato operativo SHALL admitir la marca `verify: true` con una `verifyNote`
opcional. Se consideran datos operativos los precios, los horarios de vuelo, los
importes de pases de transporte y los requisitos de visado.

#### Scenario: Dato con referencia de 2026
- **WHEN** un importe procede de tarifas de 2026 y el viaje es de 2027
- **THEN** el campo lleva `verify: true`
- **AND** la app lo renderiza con una marca visible de "verificar" en lugar de
  presentarlo como confirmado
