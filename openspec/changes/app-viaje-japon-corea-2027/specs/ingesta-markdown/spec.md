## ADDED Requirements

### Requirement: Contrato de escritura de los Markdown

El fichero `content/README.md` SHALL documentar el formato que Carlos usa en la
carpeta de Google Drive: front-matter mínimo (`ciudad`, `pais`, opcionalmente
`prioridad`), secciones con `##` y deseos como elementos de lista con etiquetas
inline `#clave: valor`.

#### Scenario: Deseo completo
- **WHEN** una línea es `- **Senso-ji** — el templo más antiguo #mapa: Senso-ji Asakusa #cuando: mañana #duracion: 1h30`
- **THEN** el parser extrae nombre `Senso-ji`, descripción `el templo más antiguo`, mapa `Senso-ji Asakusa`, momento `mañana` y duración `1h30`

#### Scenario: Etiquetas reconocidas
- **WHEN** se parsea un deseo
- **THEN** se reconocen las etiquetas `#mapa`, `#cuando`, `#duracion`, `#precio`, `#reserva`, `#con`, `#url` y `#prioridad`

### Requirement: Parser tolerante que nunca rompe el build

El parser SHALL aceptar Markdown mal formado y SHALL acumular avisos en lugar de
terminar con error, porque si escribir en Drive puede romper el build, Carlos
dejará de escribir en Drive.

#### Scenario: Fichero sin front-matter
- **WHEN** un fichero no tiene front-matter
- **THEN** la ciudad se deduce del nombre del fichero
- **AND** se registra un aviso, pero los deseos se ingieren igualmente

#### Scenario: Deseo sin metadatos
- **WHEN** una línea de lista es solo texto, sin negrita ni etiquetas
- **THEN** se ingiere como deseo válido con ese texto como nombre

#### Scenario: Sección desconocida
- **WHEN** un encabezado `##` no corresponde a ninguna sección conocida
- **THEN** sus deseos se clasifican en la categoría `otros` y se registra un aviso

#### Scenario: Fichero vacío o placeholder
- **WHEN** un fichero está vacío o solo tiene el front-matter
- **THEN** se ingiere sin deseos y se registra como pendiente de contenido, sin error

### Requirement: Identificador estable por deseo

Cada deseo SHALL recibir un `id` estable y determinista con el formato
`slug(ciudad)/slug(nombre)`, para que el itinerario pueda referenciarlo y el
informe de cobertura sea comparable entre ejecuciones.

#### Scenario: Identificador reproducible
- **WHEN** se parsea dos veces el mismo Markdown sin cambios
- **THEN** los `id` generados son idénticos

#### Scenario: Nombres con acentos y símbolos
- **WHEN** el nombre es `Kiyomizu-dera (清水寺)`
- **THEN** el slug es estable, en minúsculas, sin acentos ni caracteres no ASCII

#### Scenario: Colisión de nombres
- **WHEN** dos deseos de la misma ciudad generan el mismo slug
- **THEN** se añade un sufijo numérico y se registra un aviso

### Requirement: Inventario normalizado

`scripts/ingest.mjs` SHALL escribir `data/wishlist.json` con todos los deseos
normalizados, sus avisos y la fecha de ingesta.

#### Scenario: Ejecución de la ingesta
- **WHEN** se ejecuta `node scripts/ingest.mjs`
- **THEN** se genera `data/wishlist.json` con los deseos agrupados por ciudad
- **AND** se imprime por consola un resumen de deseos por ciudad y la lista de avisos

### Requirement: Informe de cobertura

El build SHALL cruzar el inventario de deseos con el itinerario y SHALL emitir
`data/cobertura.md` indicando qué deseos están programados y cuáles no.

#### Scenario: Deseo programado
- **WHEN** un día del itinerario referencia el `id` de un deseo, o incluye un lugar cuyo nombre coincide con él
- **THEN** el deseo aparece como programado, con el día en que se ve

#### Scenario: Deseo sin encajar
- **WHEN** un deseo no aparece en ningún día
- **THEN** aparece en la sección "sin encajar" del informe, agrupado por ciudad
- **AND** se indican los días disponibles en esa ciudad para poder encajarlo

#### Scenario: Deseo en una ciudad que no está en la ruta
- **WHEN** un deseo pertenece a una ciudad que no aparece en ningún día
- **THEN** se marca como "ciudad no visitada" para que sea una decisión consciente de ruta
