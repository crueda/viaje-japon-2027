#!/usr/bin/env node
// Parsea content/**/*.md (espejo de la carpeta de Drive) a data/wishlist.json.
//
// Regla de oro: este script NUNCA falla por un Markdown mal escrito. Acumula
// avisos y sigue. Si escribir en Drive pudiera romper el build, Carlos dejaría
// de escribir en Drive.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, basename, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONTENT = join(ROOT, 'content');
const OUT = join(ROOT, 'data', 'wishlist.json');

// Secciones conocidas: encabezado normalizado -> clave canónica.
const SECTIONS = {
  'imprescindibles': 'imprescindibles',
  'imprescindible': 'imprescindibles',
  'must': 'imprescindibles',
  'si-sobra-tiempo': 'si-sobra-tiempo',
  'si-hay-tiempo': 'si-sobra-tiempo',
  'opcionales': 'si-sobra-tiempo',
  'comer': 'comer',
  'comida': 'comer',
  'restaurantes': 'comer',
  'compras': 'compras',
  'barrios': 'barrios',
  'zonas': 'barrios',
  'con-los-chicos': 'con-los-chicos',
  'con-los-ninos': 'con-los-chicos',
  'notas': 'notas',
  'nota': 'notas',
};

const TAGS = ['mapa', 'url', 'cuando', 'duracion', 'precio', 'reserva', 'con', 'prioridad'];

const warnings = [];
const warn = (file, line, message) => warnings.push({ file, line, message });

function slug(s) {
  return String(s)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // fuera acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')                        // fuera todo lo que no sea ASCII
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'sin-nombre';
}

function walk(dir) {
  const out = [];
  let entries;
  try { entries = readdirSync(dir); } catch { return out; }
  for (const name of entries.sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { out.push(...walk(full)); continue; }
    if (extname(name).toLowerCase() !== '.md') continue;
    if (name === 'README.md' || name.startsWith('_')) continue;  // el contrato y las plantillas
    out.push(full);
  }
  return out;
}

// Front-matter mínimo: pares "clave: valor" entre dos líneas '---'.
function parseFrontMatter(lines, file) {
  if (lines[0]?.trim() !== '---') return { fm: {}, rest: lines, hadFm: false };
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end === -1) {
    warn(file, 1, 'El front-matter abre con --- pero nunca cierra. Lo ignoro y leo todo como cuerpo.');
    return { fm: {}, rest: lines, hadFm: false };
  }
  const fm = {};
  for (let i = 1; i < end; i++) {
    const m = lines[i].match(/^\s*([A-Za-zÀ-ſ_-]+)\s*:\s*(.*)$/);
    if (m) fm[slug(m[1])] = m[2].trim();
    else if (lines[i].trim()) warn(file, i + 1, `No entiendo esta línea del front-matter: "${lines[i].trim()}"`);
  }
  return { fm, rest: lines.slice(end + 1), hadFm: true };
}

// Etiquetas inline "#clave: valor" al final de la línea, en cualquier orden.
function parseTags(text) {
  const tags = {};
  const re = new RegExp(`#(${TAGS.join('|')})\\s*:\\s*`, 'gi');
  const hits = [...text.matchAll(re)];
  if (!hits.length) return { body: text.trim(), tags };
  const body = text.slice(0, hits[0].index).trim();
  hits.forEach((hit, i) => {
    const from = hit.index + hit[0].length;
    const to = i + 1 < hits.length ? hits[i + 1].index : text.length;
    const value = text.slice(from, to).trim().replace(/[·,;]+$/, '').trim();
    if (value) tags[hit[1].toLowerCase()] = value;
  });
  return { body, tags };
}

// "**Senso-ji** — el templo más antiguo" -> nombre + descripción.
function splitNameDesc(body) {
  const bold = body.match(/^\*\*(.+?)\*\*\s*(?:[—–:-]\s*)?(.*)$/);
  if (bold) return { name: bold[1].trim(), desc: bold[2].trim() };
  const dash = body.match(/^(.{2,60}?)\s+[—–]\s+(.+)$/);
  if (dash) return { name: dash[1].trim(), desc: dash[2].trim() };
  return { name: body.replace(/\*\*/g, '').trim(), desc: '' };
}

function parseFile(full) {
  const file = relative(ROOT, full).split(sep).join('/');
  const raw = readFileSync(full, 'utf8')
    .replace(/\r\n/g, '\n')
    // Los comentarios HTML son andamiaje (notas del espejo de Drive), no deseos.
    // Se vacían conservando los saltos de línea para no mover los números de línea.
    .replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''));
  const { fm, rest, hadFm } = parseFrontMatter(raw.split('\n'), file);

  let city = fm.ciudad || '';
  if (!city) {
    const h1 = rest.find(l => /^#\s+\S/.test(l));
    city = h1 ? h1.replace(/^#\s+/, '').trim() : basename(full, '.md');
    if (!hadFm) warn(file, 1, `Sin front-matter: deduzco la ciudad "${city}". Los deseos se ingieren igualmente.`);
    else warn(file, 1, `Front-matter sin "ciudad": deduzco "${city}".`);
  }
  const country = /^(kr|corea|kor)/i.test(fm.pais || '') ? 'kr' : (fm.pais ? 'jp' : '');
  const citySlug = slug(city);

  const wishes = [];
  const notes = [];
  const used = new Map();   // slug -> veces visto, para desambiguar colisiones
  let section = 'otros';
  let sectionRaw = '';

  rest.forEach((line, i) => {
    const ln = i + 1;
    const h = line.match(/^#{2,6}\s+(.+?)\s*$/);
    if (h) {
      sectionRaw = h[1].trim();
      const key = SECTIONS[slug(sectionRaw)];
      if (key) section = key;
      else {
        section = 'otros';
        warn(file, ln, `Sección "${sectionRaw}" no reconocida: sus deseos van a "otros".`);
      }
      return;
    }
    const item = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (!item) {
      const free = line.trim();
      if (free && !/^#\s/.test(free) && !/^[-=]{3,}$/.test(free) && !/^\|/.test(free)) {
        notes.push({ section, text: free, line: ln });
      }
      return;
    }
    const text = item[1].replace(/^\[[ xX]\]\s*/, '').trim();   // tolera checkboxes
    if (!text) return;

    const { body, tags } = parseTags(text);
    const { name, desc } = splitNameDesc(body || text);
    if (!name) { warn(file, ln, 'Elemento de lista sin nombre legible: lo ignoro.'); return; }

    let id = `${citySlug}/${slug(name)}`;
    const seen = used.get(id) || 0;
    used.set(id, seen + 1);
    if (seen) {
      warn(file, ln, `Dos deseos de ${city} generan el mismo id "${id}": le añado el sufijo -${seen + 1}.`);
      id = `${id}-${seen + 1}`;
    }

    wishes.push({
      id, city, citySlug, country,
      section, sectionRaw: sectionRaw || null,
      name, desc,
      priority: tags.prioridad || fm.prioridad || '',
      map: tags.mapa || '', url: tags.url || '',
      when: tags.cuando || '', duration: tags.duracion || '',
      price: tags.precio || '', booking: tags.reserva || '', who: tags.con || '',
      file, line: ln,
    });
  });

  if (!wishes.length) warn(file, 1, 'Fichero sin deseos todavía (vacío o solo plantilla): pendiente de contenido.');

  return {
    file, city, citySlug,
    country: country || 'jp',
    priority: fm.prioridad || '',
    hasFrontMatter: hadFm,
    wishCount: wishes.length,
    notes,
    wishes,
  };
}

const docs = walk(CONTENT).map(parseFile);
const wishes = docs.flatMap(d => d.wishes);

const wishlist = {
  ingestedAt: new Date().toISOString().slice(0, 10),
  source: 'content/',
  fileCount: docs.length,
  wishCount: wishes.length,
  cities: docs.map(({ wishes: _w, ...c }) => c).sort((a, b) => a.citySlug.localeCompare(b.citySlug)),
  wishes: wishes.sort((a, b) => a.id.localeCompare(b.id)),
  warnings,
};

writeFileSync(OUT, JSON.stringify(wishlist, null, 2) + '\n');

console.log(`Ingesta: ${docs.length} fichero(s), ${wishes.length} deseo(s) -> data/wishlist.json`);
for (const d of wishlist.cities) console.log(`  ${d.city.padEnd(18)} ${String(d.wishCount).padStart(3)} deseo(s)   ${d.file}`);
if (!docs.length) console.log('  (content/ no tiene todavía Markdown de ciudades: ejecuta scripts/sync-drive.mjs)');
if (warnings.length) {
  console.log(`\n${warnings.length} aviso(s) — no bloquean el build:`);
  for (const w of warnings) console.log(`  ${w.file}:${w.line}  ${w.message}`);
}
