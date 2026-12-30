import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validatePublicData } from './public-data-guard.mjs';

const root = mkdtempSync(join(tmpdir(), 'viaje-public-guard-'));
try {
  const stay = {
    booked: true,
    status: 'Confirmada',
    name: 'Hotel de ejemplo',
    bookingUrl: 'https://www.booking.com/hotel/jp/ejemplo.html',
    totalEur: 100,
  };
  const trip = { lodging: { bookings: { tokio: stay } } };
  assert.deepEqual(validatePublicData(trip, null, root), []);

  stay.bookingUrl += '?confirmation=ABC123';
  assert.match(validatePublicData(trip, null, root).join(' '), /enlace|ficha pública/);
  stay.bookingUrl = 'https://www.booking.com/hotel/jp/ejemplo.html';

  stay.reservationNumber = 'ABC123';
  const errors = validatePublicData(trip, null, root);
  assert.ok(errors.length > 0);
  assert.ok(!errors.join(' ').includes('ABC123'), 'el error no debe repetir el secreto');
  delete stay.reservationNumber;

  stay.note = ['Localizador', 'ABC123'].join(': ');
  assert.match(validatePublicData(trip, null, root).join(' '), /código de reserva/);
  stay.note = ['PIN', '1234'].join(': ');
  assert.match(validatePublicData(trip, null, root).join(' '), /código de reserva/);
  delete stay.note;

  stay.note = 'Contacto: viajero' + String.fromCharCode(64) + 'example.com';
  assert.match(validatePublicData(trip, null, root).join(' '), /correo/);
  delete stay.note;

  mkdirSync(join(root, 'content'));
  writeFileSync(join(root, 'content', 'confirmacion.png'), 'captura de ejemplo');
  assert.match(validatePublicData(trip, null, root).join(' '), /archivo no permitido/);
  rmSync(join(root, 'content', 'confirmacion.png'));

  trip.carRentals = { items: [{ id: 'ejemplo', officeUrl: 'https://car.orix.co.jp/eng/shops/?md=view&shops_pk=867' }] };
  assert.deepEqual(validatePublicData(trip, null, root), []);
  trip.carRentals.items[0].officeUrl = 'https://car.orix.co.jp/eng/mypage/';
  assert.match(validatePublicData(trip, null, root).join(' '), /ficha pública de oficina/);
  console.log('Protección de datos públicos OK');
} finally {
  rmSync(root, { recursive: true, force: true });
}
