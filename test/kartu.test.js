/**
 * Test kartu profil `hd`.
 *
 * Yang dijaga:
 *  - banner benar-benar menutupi seluruh lebar kartu (dulu gambarnya kegeser
 *    karena salah pakai titik origin sumber, jadi ada celah di kanan)
 *  - dua gaya kartu (panel vertikal & kartu lama) sama-sama menghasilkan PNG
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const png = require(path.join(__dirname, '..', 'src/utils/png.js'));
const profilecard = require(path.join(__dirname, '..', 'src/utils/profilecard.js'));

function gambarPolos(w, h, warna) {
  const data = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = warna[0];
    data[i * 4 + 1] = warna[1];
    data[i * 4 + 2] = warna[2];
    data[i * 4 + 3] = 255;
  }
  return png.decode(png.encode(w, h, data));
}

const piksel = (img, x, y) => {
  const p = (y * img.width + x) * 4;
  return [img.data[p], img.data[p + 1], img.data[p + 2]];
};

const dasar = {
  nama: 'rustproofing',
  handle: 'rustproofing',
  id: '1378952029640065045',
  avatar: null,
  dibuat: new Date('2025-06-02T00:00:00Z'),
  gabung: new Date('2025-07-11T00:00:00Z'),
  roles: [
    { name: 'Founder', color: 0x9b5cf6 },
    { name: 'Developer', color: 0x57f287 },
  ],
  badges: ['EARLY SUPPORTER'],
  accent: 0x9b5cf6,
  guild: "Nanda's server",
  voice: 'General',
  catatan: 'penampakan profil',
};

test('kartu panel: lebar 900 & banner nutup sampai ujung kanan', () => {
  const banner = gambarPolos(1200, 400, [200, 60, 60]);
  const img = png.decode(profilecard.renderProfil({ ...dasar, banner }));
  assert.strictEqual(img.width, profilecard.LW);
  for (const x of [0, 1, Math.floor(img.width / 2), img.width - 1]) {
    assert.deepStrictEqual(piksel(img, x, 20), [200, 60, 60], `banner bolong di x=${x}`);
  }
});

test('kartu panel: tanpa banner tetap jadi (motif aksen)', () => {
  const img = png.decode(profilecard.renderProfil({ ...dasar, banner: null }));
  assert.strictEqual(img.width, profilecard.LW);
  assert.ok(img.height > 800, 'kartu harus memuat panel info + daftar role');
});

test('kartu panel: data kosong nggak bikin error', () => {
  const img = png.decode(profilecard.renderProfil({}));
  assert.ok(img.width === profilecard.LW && img.height > 400);
});

test('kartu lama (gaya "kartu") masih jalan', () => {
  const img = png.decode(profilecard.render({ ...dasar, banner: null }));
  assert.strictEqual(img.width, profilecard.W);
});
