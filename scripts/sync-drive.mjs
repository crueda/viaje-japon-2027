#!/usr/bin/env node
// Trae la carpeta compartida de Google Drive a content/.
//
// Drive no da una API de descarga de carpetas sin credenciales, así que esto
// funciona en dos modos:
//
//   1. Carpeta local sincronizada (lo normal si tienes Drive de escritorio):
//        node scripts/sync-drive.mjs "G:/Mi unidad/Viaje Japon 2027"
//        node scripts/sync-drive.mjs            (usa VIAJE_DRIVE_DIR)
//
//   2. Sin carpeta local: imprime las instrucciones para el volcado manual.
//
// Nunca borra nada de content/: solo copia y sobrescribe los .md que encuentra,
// y avisa de los ficheros de content/ que ya no existen en Drive.

import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname, basename, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONTENT = join(ROOT, 'content');
const FOLDER_URL = process.env.VIAJE_DRIVE_URL;

const src = process.argv[2] || process.env.VIAJE_DRIVE_DIR || '';

function slugFile(name) {
  return name
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\.md$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') + '.md';
}

// Los ficheros transversales (no son una ciudad) van a content/transversal/.
const TRANSVERSAL = /(compras|presupuesto|equipaje|general|ideas|notas|documentos)/i;
const targetFor = (name) => TRANSVERSAL.test(name) ? 'transversal' : 'ciudades';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { out.push(...walk(full)); continue; }
    if (extname(name).toLowerCase() === '.md') out.push(full);
  }
  return out;
}

function instructions(reason) {
  console.log(`\n${reason}\n`);
  console.log('Volcado manual (30 segundos):');
  console.log(`  1. Abre ${FOLDER_URL || 'la carpeta privada del viaje en Google Drive'}`);
  console.log('  2. Descarga los .md (o exporta los Google Docs como Markdown).');
  console.log('  3. Copia cada fichero de ciudad a   content/ciudades/<ciudad>.md');
  console.log('     y los transversales a            content/transversal/<tema>.md');
  console.log('  4. node scripts/ingest.mjs && node scripts/build.mjs\n');
  console.log('Para automatizarlo, instala Google Drive para escritorio y lanza:');
  console.log('  node scripts/sync-drive.mjs "G:/Mi unidad/<carpeta del viaje>"');
  console.log('  (o define VIAJE_DRIVE_DIR una vez y llámalo sin argumentos)\n');
}

if (!src) {
  instructions('No me has dicho dónde está la carpeta de Drive en local.');
  process.exit(0);
}
if (!existsSync(src) || !statSync(src).isDirectory()) {
  instructions(`"${src}" no existe o no es una carpeta.`);
  process.exit(0);
}

const found = walk(src);
if (!found.length) {
  instructions(`En "${src}" no hay ningún .md. ¿Están los ficheros como Google Docs? Expórtalos a Markdown.`);
  process.exit(0);
}

const copied = [];
for (const full of found) {
  const name = basename(full);
  const sub = targetFor(name);
  const dest = join(CONTENT, sub, slugFile(name));
  mkdirSync(join(CONTENT, sub), { recursive: true });

  const body = readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
  const before = existsSync(dest) ? readFileSync(dest, 'utf8') : null;
  if (before === body) { copied.push({ dest, state: 'igual', name }); continue; }
  writeFileSync(dest, body);
  copied.push({ dest, state: before === null ? 'nuevo' : 'actualizado', name });
}

const arrived = new Set(copied.map(c => c.dest));
const huerfanos = [];
for (const sub of ['ciudades', 'transversal']) {
  const dir = join(CONTENT, sub);
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir).sort()) {
    if (extname(name).toLowerCase() !== '.md' || name.startsWith('_')) continue;
    const full = join(dir, name);
    if (!arrived.has(full)) huerfanos.push(relative(ROOT, full).split(sep).join('/'));
  }
}

console.log(`Sincronización desde ${src}`);
for (const c of copied) {
  console.log(`  ${c.state.padEnd(11)} ${relative(ROOT, c.dest).split(sep).join('/')}   ← ${c.name}`);
}
if (huerfanos.length) {
  console.log('\nEstán en content/ pero ya no en Drive (no los borro, decídelo tú):');
  for (const h of huerfanos) console.log('  · ' + h);
}
console.log('\nSiguiente paso:  node scripts/ingest.mjs && node scripts/build.mjs');
