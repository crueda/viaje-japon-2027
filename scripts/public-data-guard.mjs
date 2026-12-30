// Evita publicar credenciales de viaje en el JSON incrustado y en las notas
// versionadas. Los errores solo indican la ubicación; nunca imprimen el valor.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PRIVATE_KEY = /^(?:localizador|locator|pnr|pin(?:Code|Number)?|password|passphrase|secret|token|accessToken|apiKey|cvv|cvc|securityCode|accessCode|card(?:Number|Last4|Expiry|Expiration|Cvv|Cvc)|creditCard|passport(?:Number|Id)|documentNumber|nationalId|policyNumber|insuranceNumber|email|guestEmail|manageUrl|privateUrl|reservation(?:Id|Number|Code|Reference)|booking(?:Id|Number|Code|Reference|Pin)|confirmation(?:Id|Number|Code)|ticketCode|voucherCode)$/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const CODE_LABEL = /(?:localizador|n[uú]mero de reserva|c[oó]digo de reserva|booking reference|confirmation (?:code|number)|\bPNR\b|\bPIN\b|\bCVV\b)\s*(?::|#|=|\r?\n)\s*([A-Z0-9-]{3,})/gi;
const PRIVATE_QUERY_KEY = /^(?:token|auth|authorization|key|session|signature|code|(?:pin|confirmation|reservation|booking|reference|locator|ticket|voucher|order)(?:[_-]?(?:id|code|number|ref))?)$/i;
const BOOKING_FIELDS = new Set([
  'booked', 'status', 'name', 'address', 'phone', 'bookingUrl',
  'cancelUntil', 'cancelUntilLabel', 'cancellationPolicy',
  'checkIn', 'checkOut', 'totalEur', 'paymentStatus', 'note',
]);
const CAR_FIELDS = new Set([
  'id', 'title', 'date', 'dayId', 'days', 'booked', 'status',
  'office', 'officeAddress', 'officeUrl', 'mapQuery',
  'alternateOffice', 'alternateOfficeUrl', 'alternateMapQuery',
  'pickup', 'dropoff', 'routeOrigin', 'routeDestination', 'plan', 'note',
  'totalEur', 'paymentStatus', 'cancelUntil', 'cancelUntilLabel', 'cancellationPolicy',
]);

function textProblems(text, at) {
  const problems = [];
  if (EMAIL.test(text)) problems.push(`${at}: contiene una dirección de correo.`);
  for (const match of text.matchAll(CODE_LABEL)) {
    const code = match[1];
    if (/\d/.test(code) || code === code.toUpperCase()) {
      problems.push(`${at}: posible código de reserva o acceso.`);
      break;
    }
  }
  for (const match of text.matchAll(/https?:\/\/[^\s<>"'`]+/g)) {
    try {
      const url = new URL(match[0].replace(/[),.;]+$/, '').replaceAll('&amp;', '&'));
      if (url.username || url.password || [...url.searchParams.keys()].some(key => PRIVATE_QUERY_KEY.test(key)) ||
          (/^(?:www\.)?booking\.com$/i.test(url.hostname) && /\/(?:mybooking|manage|confirmation|reservation|orders)(?:\/|$)/i.test(url.pathname))) {
        problems.push(`${at}: enlace con credenciales o parámetros de reserva.`);
        break;
      }
    } catch (_) { /* Un ejemplo incompleto no es un enlace publicado. */ }
  }
  return problems;
}

function objectProblems(value, at) {
  if (typeof value === 'string') return textProblems(value, at);
  if (!value || typeof value !== 'object') return [];
  const problems = [];
  for (const [key, child] of Object.entries(value)) {
    const path = `${at}.${key}`;
    if (PRIVATE_KEY.test(key)) problems.push(`${path}: campo privado prohibido.`);
    problems.push(...objectProblems(child, path));
  }
  return problems;
}

function publicBookingUrlProblems(raw, at) {
  if (raw == null) return [];
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && /^(?:www\.)?booking\.com$/i.test(url.hostname) &&
        url.pathname.startsWith('/hotel/') && !url.search && !url.hash &&
        !url.username && !url.password) return [];
  } catch (_) { /* Se rechaza abajo. */ }
  return [`${at}: debe ser la ficha pública https://www.booking.com/hotel/... sin parámetros ni fragmento.`];
}

function publicCarOfficeUrlProblems(raw, at) {
  if (raw == null) return [];
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && url.hostname === 'car.orix.co.jp' &&
        url.pathname === '/eng/shops/' && url.searchParams.get('md') === 'view' &&
        /^\d+$/.test(url.searchParams.get('shops_pk') || '') && url.searchParams.size === 2 &&
        !url.hash && !url.username && !url.password) return [];
  } catch (_) { /* Se rechaza abajo. */ }
  return [`${at}: debe ser una ficha pública de oficina de ORIX, sin datos de reserva.`];
}

function fileProblems(root, dir) {
  const problems = [];
  const full = join(root, dir);
  let entries;
  try { entries = readdirSync(full, { withFileTypes: true }); }
  catch (_) { return problems; }
  for (const entry of entries) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) { problems.push(...fileProblems(root, rel)); continue; }
    if (entry.isFile() && /^(?:content|data|sources)(?:[\\/]|$)/.test(dir) &&
        !/\.(?:md|html|json)$/i.test(entry.name)) {
      problems.push(`${rel.replaceAll('\\', '/')}: archivo no permitido en una carpeta de datos públicos.`);
      continue;
    }
    if (!entry.isFile() || !/\.(?:md|html|json|js|mjs|txt|webmanifest|yaml|yml|css)$/i.test(entry.name)) continue;
    const body = readFileSync(join(root, rel), 'utf8');
    for (const problem of textProblems(body, rel.replaceAll('\\', '/'))) problems.push(problem);
  }
  return problems;
}

export function validatePublicData(trip, wishlist, root) {
  const problems = [...objectProblems(trip, 'data/trip.json')];
  if (wishlist) problems.push(...objectProblems(wishlist, 'data/wishlist.json'));
  for (const [city, booking] of Object.entries(trip.lodging?.bookings || {})) {
    const at = `data/trip.json.lodging.bookings.${city}`;
    if (!booking || typeof booking !== 'object' || Array.isArray(booking)) {
      problems.push(`${at}: la ficha debe ser un objeto.`);
      continue;
    }
    for (const key of Object.keys(booking)) {
      if (!BOOKING_FIELDS.has(key)) problems.push(`${at}.${key}: campo no permitido en una reserva pública.`);
    }
    problems.push(...publicBookingUrlProblems(booking.bookingUrl, `${at}.bookingUrl`));
  }
  for (const [index, rental] of (trip.carRentals?.items || []).entries()) {
    const at = `data/trip.json.carRentals.items[${index}]`;
    if (!rental || typeof rental !== 'object' || Array.isArray(rental)) {
      problems.push(`${at}: la ficha debe ser un objeto.`);
      continue;
    }
    for (const key of Object.keys(rental)) {
      if (!CAR_FIELDS.has(key)) problems.push(`${at}.${key}: campo no permitido en una reserva pública de coche.`);
    }
    for (const key of ['officeUrl', 'alternateOfficeUrl']) {
      problems.push(...publicCarOfficeUrlProblems(rental[key], `${at}.${key}`));
    }
  }
  for (const dir of ['.github', 'content', 'data', 'docs', 'openspec', 'scripts', 'sources', 'src']) {
    problems.push(...fileProblems(root, dir));
  }
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'README.md']) {
    try { problems.push(...textProblems(readFileSync(join(root, name), 'utf8'), name)); }
    catch (_) { /* La documentación de raíz es opcional para el test aislado. */ }
  }
  return [...new Set(problems)];
}
