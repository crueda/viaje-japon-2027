#!/usr/bin/env node
// Genera docs/index.html a partir de data/trip.json + src/app.template.html,
// y escribe el informe de cobertura data/cobertura.md.
//
//   data/trip.json ─────────┐
//   data/wishlist.json ─────┼─> build.mjs ─> docs/index.html
//   src/app.template.html ──┘              └> data/cobertura.md
//
// El build es determinista: no mete relojes ni valores aleatorios en la salida.
// Dos ejecuciones seguidas producen ficheros byte a byte idénticos.
//
// Falla (código 1) si el itinerario está roto o hay datos privados publicables.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validatePublicData } from './public-data-guard.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const p = (...s) => join(ROOT, ...s);

const errors = [];
const notices = [];

const read = (rel) => readFileSync(p(rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

const trip = readJson('data/trip.json');
const wishlist = existsSync(p('data/wishlist.json')) ? readJson('data/wishlist.json') : null;
const template = read('src/app.template.html');

// ---------------------------------------------------------------- validación

const ONE_DAY = 86400000;
const isoPlus = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * ONE_DAY).toISOString().slice(0, 10);
const COUNTRIES = new Set(['jp', 'kr', 'es']);

const days = Array.isArray(trip.days) ? trip.days : [];
if (!days.length) errors.push('data/trip.json no tiene ningún día.');

days.forEach((d, i) => {
  const at = `día ${i + 1} (${d.date || 'sin fecha'})`;
  if (d.id !== i + 1) errors.push(`${at}: el id es ${d.id} y debería ser ${i + 1}. Los ids van de 1 a N sin saltos.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) errors.push(`${at}: la fecha no es ISO YYYY-MM-DD.`);
  else if (i > 0 && d.date !== isoPlus(days[i - 1].date, 1)) {
    errors.push(`${at}: la fecha no es el día siguiente a ${days[i - 1].date}. Falta o sobra un día.`);
  }
  for (const field of ['emoji', 'title', 'location', 'country']) {
    if (!d[field]) errors.push(`${at}: falta "${field}".`);
  }
  if (d.country && !COUNTRIES.has(d.country)) errors.push(`${at}: country "${d.country}" no es jp, kr ni es.`);

  // Todas las noches menos la última necesitan cama. Aviso, no error.
  if (i < days.length - 1 && !d.sleep) notices.push(`${at}: sin alojamiento asignado ("sleep" vacío).`);

  for (const key of ['places', 'food']) {
    (d[key] || []).forEach((pl, j) => {
      if (!pl.name) errors.push(`${at}: ${key}[${j}] sin "name".`);
      if (!pl.q && !pl.url) errors.push(`${at}: ${key}[${j}] "${pl.name}" no tiene "q" ni "url": no se puede enlazar al mapa.`);
    });
  }
});

if (days.length) {
  if (days[0].date !== trip.meta?.start) errors.push(`El primer día es ${days[0].date} pero meta.start dice ${trip.meta?.start}.`);
  const last = days[days.length - 1];
  if (last.date !== trip.meta?.end) errors.push(`El último día es ${last.date} pero meta.end dice ${trip.meta?.end}.`);
}

// Toda ciudad citada por un día debe tener ficha, y toda ficha debería usarse.
const cityKeys = new Set(Object.keys(trip.cities || {}));
const citiesUsed = new Set(days.map(d => d.city).filter(Boolean));
for (const c of [...citiesUsed].sort()) {
  if (!cityKeys.has(c)) notices.push(`La ciudad "${c}" aparece en el itinerario pero no tiene ficha en trip.cities.`);
}
for (const c of [...cityKeys].sort()) {
  if (!citiesUsed.has(c) && c !== 'gion-matsuri') notices.push(`La ficha de ciudad "${c}" no la usa ningún día.`);
}

errors.push(...validatePublicData(trip, wishlist, ROOT));

if (errors.length) {
  console.error(`\nBuild bloqueado (${errors.length} problema(s)):\n`);
  for (const e of errors) console.error('  · ' + e);
  console.error('\nNo se ha generado nada. Corrige los problemas indicados y vuelve a lanzar el build.\n');
  process.exit(1);
}

// ------------------------------------------------------- informe de cobertura

const norm = (s) => String(s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Índice de lo que ya está programado: ids referenciados y nombres de lugares.
const scheduledById = new Map();
const scheduledByName = new Map();
for (const d of days) {
  for (const id of d.wishes || []) {
    if (!scheduledById.has(id)) scheduledById.set(id, d);
  }
  for (const pl of [...(d.places || []), ...(d.food || [])]) {
    const k = norm(pl.name);
    if (k && !scheduledByName.has(k)) scheduledByName.set(k, d);
  }
}

const daysByCity = new Map();
for (const d of days) {
  if (!d.city) continue;
  if (!daysByCity.has(d.city)) daysByCity.set(d.city, []);
  daysByCity.get(d.city).push(d);
}

const dayRef = (d) => `día ${d.id} (${d.date}) · ${d.title}`;

const cov = { scheduled: [], unplaced: [], unvisited: [] };
for (const w of wishlist?.wishes || []) {
  const hit = scheduledById.get(w.id) || scheduledByName.get(norm(w.name));
  if (hit) cov.scheduled.push({ w, day: hit });
  else if (daysByCity.has(w.citySlug)) cov.unplaced.push(w);
  else cov.unvisited.push(w);
}

const groupBy = (arr, key) => arr.reduce((m, x) => ((m[key(x)] ??= []).push(x), m), {});

const md = [];
md.push('# Informe de cobertura');
md.push('');
md.push('Generado por `scripts/build.mjs`. Cruza los deseos de `data/wishlist.json`');
md.push('(lo que hay escrito en Drive) con el itinerario decidido en `data/trip.json`.');
md.push('');
if (!wishlist) {
  md.push('> **Todavía no hay inventario de deseos.** Ejecuta `node scripts/ingest.mjs`.');
} else if (!wishlist.wishCount) {
  md.push('> **Los Markdown de Drive están todavía vacíos** (' + wishlist.fileCount + ' fichero(s), 0 deseos).');
  md.push('> El itinerario actual es una propuesta mía, no una respuesta a vuestra lista.');
  md.push('> En cuanto volquéis cosas en Drive, este informe dirá qué encaja y qué no.');
} else {
  md.push(`Deseos ingeridos: **${wishlist.wishCount}** de ${wishlist.fileCount} fichero(s) (ingesta del ${wishlist.ingestedAt}).`);
  md.push('');
  md.push(`| | |`);
  md.push(`|---|---|`);
  md.push(`| ✅ Programados | ${cov.scheduled.length} |`);
  md.push(`| ⏳ Sin encajar | ${cov.unplaced.length} |`);
  md.push(`| 🗺️ Ciudad no visitada | ${cov.unvisited.length} |`);
}
md.push('');

md.push('## ✅ Programados');
md.push('');
if (!cov.scheduled.length) md.push('_Nada todavía._');
for (const [city, list] of Object.entries(groupBy(cov.scheduled, x => x.w.city)).sort()) {
  md.push(`### ${city}`);
  md.push('');
  for (const { w, day } of list) md.push(`- **${w.name}** — ${dayRef(day)}`);
  md.push('');
}

md.push('## ⏳ Sin encajar');
md.push('');
md.push('Están en una ciudad que sí visitamos, pero ningún día los recoge.');
md.push('Debajo de cada ciudad, los días disponibles para meterlos.');
md.push('');
if (!cov.unplaced.length) md.push('_Nada pendiente._');
for (const [city, list] of Object.entries(groupBy(cov.unplaced, w => w.city)).sort()) {
  const slugCity = list[0].citySlug;
  md.push(`### ${city}`);
  md.push('');
  for (const w of list) {
    const bits = [w.section, w.priority && `prioridad ${w.priority}`, w.when, w.duration, w.price, w.booking && `reserva: ${w.booking}`]
      .filter(Boolean).join(' · ');
    md.push(`- **${w.name}**${w.desc ? ` — ${w.desc}` : ''}${bits ? `  \n  <sub>${bits}</sub>` : ''}`);
  }
  md.push('');
  md.push('  Días disponibles:');
  for (const d of daysByCity.get(slugCity)) md.push(`  - ${dayRef(d)}`);
  md.push('');
}

md.push('## 🗺️ Ciudad no visitada');
md.push('');
md.push('Estos deseos están en ciudades que la ruta no toca. Meterlos exige');
md.push('cambiar la ruta: es una decisión consciente, no un hueco que rellenar.');
md.push('');
if (!cov.unvisited.length) md.push('_Ninguno._');
for (const [city, list] of Object.entries(groupBy(cov.unvisited, w => w.city)).sort()) {
  md.push(`### ${city} — no está en la ruta`);
  md.push('');
  for (const w of list) md.push(`- **${w.name}**${w.desc ? ` — ${w.desc}` : ''}`);
  md.push('');
}

md.push('## 🔍 Avisos del itinerario');
md.push('');
if (!notices.length) md.push('_Ninguno._');
for (const n of notices) md.push(`- ${n}`);
md.push('');

md.push('## 📝 Avisos de la ingesta');
md.push('');
if (!wishlist?.warnings?.length) md.push('_Ninguno._');
for (const w of wishlist?.warnings || []) md.push(`- \`${w.file}:${w.line}\` — ${w.message}`);
md.push('');

writeFileSync(p('data/cobertura.md'), md.join('\n'));

// ------------------------------------------------------------------ inyección

const START = '/* @@TRIP_DATA_START@@ */';
const END = '/* @@TRIP_DATA_END@@ */';
const from = template.indexOf(START);
const to = template.indexOf(END);
if (from === -1 || to === -1 || to < from) {
  console.error(`src/app.template.html no tiene los centinelas ${START} … ${END}.`);
  process.exit(1);
}

// El JSON va embebido: la app abre sin red, que es el punto de todo esto.
// </script> dentro de una cadena cerraría el script antes de tiempo.
const payload = JSON.stringify(trip).replace(
  /[<\u2028\u2029]/g,
  c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
);

const banner = [
  '<!--',
  '  FICHERO GENERADO — NO EDITAR A MANO.',
  '',
  '  Lo genera `node scripts/build.mjs` a partir de:',
  '    data/trip.json          el itinerario (la fuente de verdad)',
  '    src/app.template.html   la plantilla de la app',
  '',
  '  Cualquier cambio hecho aquí se pierde en el siguiente build.',
  `  Viaje: ${trip.meta.title} · ${trip.meta.start} a ${trip.meta.end}`,
  '-->',
].join('\n');

let html = template.slice(0, from) + START + '\nconst TRIP = ' + payload + ';\n' + END + template.slice(to + END.length);

html = /^\s*<!doctype html>/i.test(html)
  ? html.replace(/^(\s*<!doctype html>)/i, `$1\n${banner}`)
  : banner + '\n' + html;

// Icono como SVG en línea: sin ficheros binarios en el repo y nítido a cualquier tamaño.
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
  + '<rect width="512" height="512" fill="#bc002d"/>'
  + '<circle cx="256" cy="256" r="122" fill="#fff"/></svg>';
const iconUrl = 'data:image/svg+xml,' + encodeURIComponent(icon);

const manifest = {
  name: trip.meta.title,
  short_name: 'Japón 2027',
  description: trip.meta.subtitle,
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#f7f5f2',
  theme_color: '#bc002d',
  lang: 'es',
  icons: [
    { src: iconUrl, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    { src: iconUrl, sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
  ],
};

// La huella del HTML identifica la versión mostrada por la app y la caché del
// service worker. Se calcula antes de inyectarla para evitar una referencia
// circular. Determinista: sale del contenido, no del reloj.
const VERSION_TOKEN = '@@APP_VERSION@@';
if (html.split(VERSION_TOKEN).length !== 2) {
  console.error(`src/app.template.html debe incluir ${VERSION_TOKEN} una sola vez.`);
  process.exit(1);
}
const stamp = createHash('sha256').update(html).digest('hex').slice(0, 12);
html = html.replace(VERSION_TOKEN, stamp);
const sw = `// FICHERO GENERADO por scripts/build.mjs — no editar a mano.
// Cachea el armazón de la app para que abra sin cobertura (metro, avión, roaming malo).
const CACHE_PREFIX = 'viaje-japon-2027-';
const CACHE = CACHE_PREFIX + '${stamp}';
const SHELL = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // El indicador de versión debe consultarse siempre en la red.
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/version.txt')) return;

  // Cache-first: la app abre sin conexión y avisa cuando hay una versión nueva.
  e.respondWith(
    caches.match(req).then((hit) => {
      const live = fetch(req)
        .then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => hit);
      return hit || live;
    }),
  );
});
`;

mkdirSync(p('docs'), { recursive: true });
writeFileSync(p('docs/index.html'), html);
writeFileSync(p('docs/manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(p('docs/version.txt'), stamp + '\n');
writeFileSync(p('docs/sw.js'), sw);
writeFileSync(p('docs/.nojekyll'), '');   // que GitHub Pages no toque nada

const kb = (s) => (Buffer.byteLength(s, 'utf8') / 1024).toFixed(1) + ' KB';
console.log(`Build OK · ${days.length} días · docs/index.html ${kb(html)} (datos ${kb(payload)})`);
console.log(`Cobertura · ${cov.scheduled.length} programados, ${cov.unplaced.length} sin encajar, ${cov.unvisited.length} en ciudad no visitada -> data/cobertura.md`);
if (notices.length) {
  console.log(`\n${notices.length} aviso(s):`);
  for (const n of notices) console.log('  · ' + n);
}
