## 1. Estructura y contrato de datos

- [x] 1.1 Crear la estructura del repositorio (`data/`, `src/`, `scripts/`, `content/`, `docs/`)
- [x] 1.2 Escribir `content/README.md` con el contrato de escritura de los Markdown de Drive
- [x] 1.3 Crear `content/_plantilla-ciudad.md` para copiar y pegar en Drive
- [ ] 1.4 Espejar en `content/` los ficheros que ya existen en Drive (`Tokio.md`, `Compras Japón 2027.md`)
      — `compras.md` está; `tokio.md` se sobrescribió por error y se ha dejado vacío:
      hay que recuperarlo con `node scripts/sync-drive.mjs`

## 2. Itinerario base

- [x] 2.1 Definir `meta` del viaje (fechas 1–25 jul 2027, viajeros, revisiones)
- [x] 2.2 Escribir los 25 días en `data/trip.json` con la ruta acordada
- [x] 2.3 Añadir las fichas de ciudad (cómo llegar, cómo moverse, avisos)
- [x] 2.4 Añadir vuelos, alojamientos (pendientes de reservar), pases de transporte
- [x] 2.5 Añadir información práctica: documentos, presupuesto, cultura, equipaje, apps, frases
- [x] 2.6 Añadir la lista de reserva (ideas que no entraron y por qué)

## 3. Aplicación

- [x] 3.1 Sistema de diseño: tokens de color claro/oscuro, tipografía, acentos por país
- [x] 3.2 Estructura de páginas y barra de navegación inferior de 5 pestañas
- [x] 3.3 Pestaña Días: tira horizontal + render del detalle del día
- [x] 3.4 Pestaña Hoy: cuenta atrás / día actual / viaje completado
- [x] 3.5 Pestaña Ruta: línea temporal + ficha modal de ciudad
- [x] 3.6 Pestaña Info: vuelos, alojamiento, transporte, documentos, presupuesto, cultura, equipaje, apps, frases
- [x] 3.7 Tema claro/oscuro con persistencia y respeto de la preferencia del sistema
- [x] 3.8 Persistencia de estado local tolerante a fallos de `localStorage`
- [x] 3.9 Lista de preparativos con marcas persistentes
- [x] 3.10 Manifiesto, service worker y metadatos para instalación en pantalla de inicio

## 4. Conversor de divisas

- [x] 4.1 Adaptar el conversor EUR/JPY de `sources/index-yen.html` al sistema de diseño de la app
- [x] 4.2 Ampliar a KRW con selector de divisa
- [x] 4.3 Una sola petición al BCE para ambas divisas
- [x] 4.4 Degradación red → `localStorage` → valor compilado, con estado visible
- [x] 4.5 Tabla de referencia rápida por divisa

## 5. Ingesta y build

- [x] 5.1 `scripts/ingest.mjs`: parser tolerante de Markdown a `data/wishlist.json`
- [x] 5.2 `scripts/build.mjs`: validación del itinerario + inyección en la plantilla
- [x] 5.3 Informe de cobertura `data/cobertura.md` (programado / sin encajar / ciudad no visitada)
- [x] 5.4 `scripts/sync-drive.mjs`: sincronización de la carpeta de Drive a `content/`
- [x] 5.5 Verificar que el build es determinista (dos ejecuciones idénticas)

## 6. Publicación

- [x] 6.1 `docs/.nojekyll`, `manifest.webmanifest`, `sw.js` y cabecera de "fichero generado" en `docs/index.html`
- [x] 6.2 `README.md` con el flujo de trabajo y `CLAUDE.md` con las instrucciones de re-planificación
- [ ] 6.3 Commit y push a `main`
- [ ] 6.4 Activar GitHub Pages con origen `/docs` y comprobar que el sitio responde (lo tiene que hacer Carlos en los ajustes del repo)

## 7. Pendiente de Carlos (no bloquea esta entrega)

- [ ] 7.1 Confirmar las fechas exactas del viaje (asumido 1–25 jul 2027)
- [ ] 7.2 Volcar en Drive los Markdown por ciudad para la primera re-planificación
- [ ] 7.3 Decidir sobre las sugerencias abiertas (Gion Matsuri, USJ, 3ª noche en Okinawa, Takayama)
- [ ] 7.4 Verificar precios, vuelos y requisitos de visado cuando se abran ventas de 2027
