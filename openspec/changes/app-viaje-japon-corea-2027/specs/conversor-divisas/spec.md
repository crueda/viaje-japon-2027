## ADDED Requirements

### Requirement: Conversión entre euro, yen y won

La pestaña **Cambio** SHALL convertir entre EUR y las dos divisas del viaje
(JPY y KRW), en ambos sentidos.

#### Scenario: Conversión de euros a yenes
- **WHEN** el usuario escribe `50` en el campo de euros con JPY seleccionado
- **THEN** el campo de yenes muestra el resultado sin decimales, porque el yen no los usa

#### Scenario: Conversión inversa
- **WHEN** el usuario escribe en el campo de la divisa extranjera
- **THEN** se recalcula el campo de euros con dos decimales

#### Scenario: Cambio de divisa manteniendo el importe
- **WHEN** el usuario cambia de JPY a KRW
- **THEN** se conserva el importe en euros y se recalcula la divisa extranjera con el tipo del won

#### Scenario: Entrada con coma decimal
- **WHEN** el usuario escribe `12,50`
- **THEN** se interpreta como doce euros con cincuenta, porque el teclado español usa coma

#### Scenario: Entrada no numérica
- **WHEN** el campo se vacía o contiene texto no numérico
- **THEN** el campo de destino se vacía y no se muestra `NaN`

### Requirement: Tipo de cambio del BCE con degradación en tres niveles

La app SHALL obtener los tipos de referencia diarios del Banco Central Europeo
para JPY y KRW en una sola petición, y SHALL degradar en este orden: red →
último valor guardado en `localStorage` → valor fijo compilado en el build.

#### Scenario: Actualización correcta
- **WHEN** hay conexión y el BCE responde
- **THEN** se guardan tipo y fecha en `localStorage`
- **AND** el estado muestra "Al día" con la fecha del tipo

#### Scenario: Sin conexión con valor guardado
- **WHEN** la petición falla y hay un valor previo en `localStorage`
- **THEN** se usa ese valor
- **AND** el estado muestra "Sin conexión" junto con la fecha del tipo guardado, para que quede claro que no es de hoy

#### Scenario: Sin conexión y sin valor guardado
- **WHEN** la petición falla y no hay nada guardado
- **THEN** se usa el valor fijo compilado en el build
- **AND** el estado indica que es una referencia aproximada

#### Scenario: El origen del tipo se declara
- **WHEN** se muestra el tipo de cambio
- **THEN** se indica que es el tipo de referencia del BCE y que no coincide con el que aplicará la tarjeta o la casa de cambio

### Requirement: Tabla de referencia rápida

La pestaña **Cambio** SHALL mostrar una tabla de equivalencias para importes
habituales de cada divisa, calculada con el tipo vigente, sin necesidad de
teclear.

#### Scenario: Referencia en yenes
- **WHEN** JPY está seleccionado
- **THEN** se muestran las equivalencias en euros de 100, 500, 1.000, 3.000, 5.000 y 10.000 yenes

#### Scenario: Referencia en wones
- **WHEN** KRW está seleccionado
- **THEN** se muestran las equivalencias de importes habituales en wones, del orden de 1.000 a 100.000

#### Scenario: La tabla sigue al tipo
- **WHEN** se actualiza el tipo de cambio
- **THEN** la tabla se recalcula sin recargar la página

### Requirement: Funcionamiento sin conexión

El conversor SHALL ser utilizable en modo avión.

#### Scenario: Conversión en modo avión
- **WHEN** se abre la pestaña Cambio sin conexión
- **THEN** se puede convertir con el último tipo conocido
- **AND** el botón de actualizar sigue disponible y no bloquea la interfaz al fallar
