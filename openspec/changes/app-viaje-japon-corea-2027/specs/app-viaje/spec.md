## ADDED Requirements

### Requirement: Aplicación autocontenida y offline

`docs/index.html` SHALL ser un único fichero que incluya todo el CSS, el
JavaScript y los datos del viaje embebidos. La app SHALL renderizar el
itinerario completo sin realizar ninguna petición de red.

#### Scenario: Apertura sin conexión
- **WHEN** se abre la app en un móvil en modo avión, con el fichero ya en caché del navegador
- **THEN** se muestran las 5 pestañas y el itinerario completo de los 25 días
- **AND** no aparece ningún error ni hueco de contenido

#### Scenario: Sin dependencias externas
- **WHEN** se inspecciona el HTML publicado
- **THEN** no contiene ninguna etiqueta `script src` ni `link rel=stylesheet` apuntando a un dominio externo

### Requirement: Navegación de cinco pestañas

La app SHALL ofrecer una barra inferior fija con exactamente cinco secciones:
**Hoy**, **Días**, **Ruta**, **Cambio** e **Info**.

#### Scenario: Cambio de pestaña
- **WHEN** se pulsa una pestaña de la barra inferior
- **THEN** se muestra solo esa página y su botón queda marcado como activo
- **AND** la posición de scroll vuelve al principio de la página

### Requirement: Pestaña Hoy sensible a la fecha

La pestaña **Hoy** SHALL adaptar su contenido a la fecha actual del dispositivo
en relación con las fechas del viaje.

#### Scenario: Antes del viaje
- **WHEN** la fecha actual es anterior a `meta.start`
- **THEN** se muestra una cuenta atrás con los días que faltan
- **AND** un resumen del viaje y los siguientes puntos pendientes de preparación

#### Scenario: Durante el viaje
- **WHEN** la fecha actual está entre `meta.start` y `meta.end`
- **THEN** se muestra el plan del día de hoy completo
- **AND** un acceso al día siguiente

#### Scenario: Después del viaje
- **WHEN** la fecha actual es posterior a `meta.end`
- **THEN** se muestra un mensaje de viaje completado

### Requirement: Vista de días navegable

La pestaña **Días** SHALL mostrar una tira horizontal de pestañas, una por día,
con desplazamiento horizontal, y el detalle del día seleccionado.

#### Scenario: Selección de día
- **WHEN** se pulsa el día 12
- **THEN** se muestra el detalle del día 12 y su pestaña queda activa
- **AND** la tira horizontal desplaza la pestaña activa a la vista

#### Scenario: El día de hoy se distingue
- **WHEN** la fecha actual coincide con la de un día del viaje
- **THEN** la pestaña de ese día se marca visualmente como "hoy"
- **AND** al abrir la pestaña Días se selecciona ese día por defecto

### Requirement: Ruta con detalle por ciudad

La pestaña **Ruta** SHALL mostrar una línea temporal de los 25 días. Al pulsar
un día SHALL abrirse una ficha con la información de la ciudad correspondiente
(cómo llegar, cómo moverse, qué no perderse, dónde comer, avisos).

#### Scenario: Apertura y cierre de la ficha de ciudad
- **WHEN** se pulsa un día de la línea temporal
- **THEN** se abre una ficha inferior con los datos de esa ciudad
- **AND** se cierra al pulsar el botón de cerrar, al pulsar fuera de la ficha o al pulsar Escape

### Requirement: Tema claro y oscuro persistente

La app SHALL permitir alternar entre tema claro y oscuro, respetando la
preferencia del sistema en la primera visita y recordando la elección después.

#### Scenario: Primera visita con sistema en oscuro
- **WHEN** se abre la app por primera vez y el sistema prefiere el tema oscuro
- **THEN** la app se muestra en oscuro

#### Scenario: Elección recordada
- **WHEN** se cambia el tema y se recarga la app
- **THEN** se mantiene el tema elegido, aunque difiera del sistema

### Requirement: Identidad visual por país

La app SHALL distinguir visualmente los días de Japón de los de Corea del Sur.

#### Scenario: Día en Corea
- **WHEN** se muestra un día con `country: "kr"`
- **THEN** su cabecera usa el color de acento de Corea y su bandera, en lugar de los de Japón

### Requirement: Estado local del usuario

La app SHALL guardar en `localStorage` el tema, el último día visitado y las
marcas de la lista de preparativos, y SHALL seguir funcionando si
`localStorage` no está disponible.

#### Scenario: localStorage bloqueado
- **WHEN** el navegador tiene el almacenamiento del sitio bloqueado
- **THEN** la app se renderiza correctamente con los valores por defecto
- **AND** no se produce ninguna excepción sin capturar
