## ADDED Requirements

### Requirement: Build determinista y sin dependencias

`node scripts/build.mjs` SHALL generar `docs/index.html` usando únicamente la
librería estándar de Node (>= 20), sin `node_modules`.

#### Scenario: Dos builds seguidos
- **WHEN** se ejecuta el build dos veces sin cambiar ninguna entrada
- **THEN** el `docs/index.html` resultante es byte a byte idéntico

#### Scenario: Repositorio recién clonado
- **WHEN** se clona el repositorio y se ejecuta el build sin instalar nada
- **THEN** el build termina correctamente

### Requirement: Validación en tiempo de build

El build SHALL validar los datos antes de escribir la salida y SHALL fallar con
un mensaje accionable si el itinerario es incoherente.

#### Scenario: Fecha o día inconsistente
- **WHEN** faltan días, hay fechas duplicadas o los `id` tienen saltos
- **THEN** el build falla indicando el día concreto y la comprobación que no se cumple
- **AND** no se sobrescribe el `docs/index.html` anterior

#### Scenario: Marcador de inyección ausente
- **WHEN** la plantilla no contiene los centinelas de inyección de datos
- **THEN** el build falla explicando que la plantilla está corrupta

#### Scenario: Aviso no bloqueante
- **WHEN** hay avisos de menor gravedad (una noche sin alojamiento, un deseo sin encajar)
- **THEN** el build termina correctamente y los recoge en `data/cobertura.md`

### Requirement: Publicación en GitHub Pages desde /docs

El sitio SHALL publicarse en GitHub Pages con `/docs` de la rama por defecto
como origen.

#### Scenario: Despliegue tras un push
- **WHEN** se hace push de un `docs/index.html` regenerado a la rama por defecto
- **THEN** GitHub Pages sirve la versión nueva en la URL del proyecto

#### Scenario: Jekyll desactivado
- **WHEN** se publica el sitio
- **THEN** existe `docs/.nojekyll` para que GitHub sirva los ficheros tal cual

### Requirement: Instalable como aplicación en el móvil

El sitio SHALL poder añadirse a la pantalla de inicio de un móvil y abrirse en
modo aplicación.

#### Scenario: Añadir a pantalla de inicio
- **WHEN** se añade la app a la pantalla de inicio en iOS o Android
- **THEN** se abre a pantalla completa, con su nombre e icono
- **AND** el contenido sigue disponible sin conexión una vez cargada

### Requirement: El artefacto generado se versiona

`docs/index.html` SHALL estar bajo control de versiones, porque GitHub Pages lo
sirve directamente del repositorio y no hay paso de compilación en el servidor.

#### Scenario: Cambio de itinerario publicado
- **WHEN** se modifica `data/trip.json`
- **THEN** el commit incluye tanto el JSON como el `docs/index.html` regenerado
