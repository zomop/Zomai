/**
 * 🪪 Kartu penampakan profil Discord — versi HD, digambar sendiri.
 *
 * Isinya sama seperti yang orang lihat waktu buka profil kamu: banner, avatar,
 * nama tampilan, username, tanggal gabung, tanggal akun dibuat, dan daftar role.
 *
 * Yang TIDAK bisa ditampilkan (bukan karena males, tapi Discord nggak ngasih):
 *   - Bio / About Me  → bot memang nggak boleh baca bio orang
 *   - Connections (GitHub/Steam/dll) → data privat akun
 *   - Status online (titik hijau) → butuh intent GuildPresences (privileged)
 *
 * Zero dependency: pakai `png.js` (decode/encode) + `pixelfont.js`.
 */
'use strict';

const png = require('./png');
const { SIZE: GLYPH, glyph } = require('./pixelfont');

const W = 1200;
const PAD = 48;

const C = {
  bg: [11, 15, 26, 255],
  panel: [18, 23, 38, 255],
  line: [30, 38, 56, 255],
  text: [240, 244, 255, 255],
  dim: [150, 163, 187, 255],
  faint: [104, 117, 143, 255],
};

const AVATAR = 220;

// ---------- surface dasar ----------

class Surface {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4);
  }

  fill(x, y, w, h, color) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      let p = (yy * this.w + x0) * 4;
      for (let xx = x0; xx < x1; xx++) {
        this.data[p++] = color[0];
        this.data[p++] = color[1];
        this.data[p++] = color[2];
        this.data[p++] = color[3];
      }
    }
  }

  /** Kotak semi transparan (buat scrim/gradasi). */
  veil(x, y, w, h, rgba) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    const a = rgba[3] / 255;
    for (let yy = y0; yy < y1; yy++) {
      let p = (yy * this.w + x0) * 4;
      for (let xx = x0; xx < x1; xx++) {
        this.data[p] = Math.round(this.data[p] * (1 - a) + rgba[0] * a);
        this.data[p + 1] = Math.round(this.data[p + 1] * (1 - a) + rgba[1] * a);
        this.data[p + 2] = Math.round(this.data[p + 2] * (1 - a) + rgba[2] * a);
        this.data[p + 3] = 255;
        p += 4;
      }
    }
  }

  char(ch, x, y, scale, color) {
    const g = glyph(ch);
    if (!g) return;
    for (let row = 0; row < GLYPH; row++) {
      const bits = g[row];
      if (!bits) continue;
      for (let col = 0; col < GLYPH; col++) {
        if ((bits >> (7 - col)) & 1) this.fill(x + col * scale, y + row * scale, scale, scale, color);
      }
    }
  }
}

// ---------- gambar ----------

/** Ambil piksel gambar dengan sampling bilinear. */
function sample(img, fx, fy) {
  const x = Math.max(0, Math.min(img.width - 1, fx));
  const y = Math.max(0, Math.min(img.height - 1, fy));
  const x1 = Math.min(img.width - 1, Math.floor(x) + 1);
  const y1 = Math.min(img.height - 1, Math.floor(y) + 1);
  const tx = x - Math.floor(x);
  const ty = y - Math.floor(y);
  const at = (px, py) => {
    const p = (py * img.width + px) * 4;
    return [img.data[p], img.data[p + 1], img.data[p + 2], img.data[p + 3]];
  };
  const a = at(Math.floor(x), Math.floor(y));
  const b = at(x1, Math.floor(y));
  const c = at(Math.floor(x), y1);
  const d = at(x1, y1);
  const mix = (i) => Math.round(a[i] * (1 - tx) * (1 - ty) + b[i] * tx * (1 - ty) + c[i] * (1 - tx) * ty + d[i] * tx * ty);
  return [mix(0), mix(1), mix(2), mix(3)];
}

/** Tempel gambar menutupi area (cover crop) + opsional sudut lengkung. */
function cover(surf, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = img.width * scale;
  const sh = img.height * scale;
  const ox = x + (w - sw) / 2;
  const oy = y + (h - sh) / 2;
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const px = Math.round(ox + xx);
      const py = Math.round(oy + yy);
      if (px < 0 || py < 0 || px >= surf.w || py >= surf.h) continue;
      const s = sample(img, (xx + (x - ox)) / scale, (yy + (y - oy)) / scale);
      if (s[3] < 8) continue;
      const p = (py * surf.w + px) * 4;
      const a = s[3] / 255;
      surf.data[p] = Math.round(surf.data[p] * (1 - a) + s[0] * a);
      surf.data[p + 1] = Math.round(surf.data[p + 1] * (1 - a) + s[1] * a);
      surf.data[p + 2] = Math.round(surf.data[p + 2] * (1 - a) + s[2] * a);
      surf.data[p + 3] = 255;
    }
  }
}

/** Avatar dibikin bulat, plus cincin. */
function avatarCircle(surf, img, cx, cy, r, ring) {
  for (let y = cy - r - ring; y <= cy + r + ring; y++) {
    for (let x = cx - r - ring; x <= cx + r + ring; x++) {
      if (x < 0 || y < 0 || x >= surf.w || y >= surf.h) continue;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const p = (y * surf.w + x) * 4;
      if (dist <= r) {
        const s = img ? sample(img, ((dx + r) / (2 * r)) * img.width, ((dy + r) / (2 * r)) * img.height) : [40, 46, 64, 255];
        const a = (s[3] || 255) / 255;
        surf.data[p] = Math.round(s[0] * a);
        surf.data[p + 1] = Math.round(s[1] * a);
        surf.data[p + 2] = Math.round(s[2] * a);
        surf.data[p + 3] = 255;
      } else if (dist <= r + ring) {
        surf.data[p] = 11;
        surf.data[p + 1] = 15;
        surf.data[p + 2] = 26;
        surf.data[p + 3] = 255;
      }
    }
  }
}

// ---------- teks ----------

const charW = (scale) => GLYPH * scale;
const textW = (s, scale) => [...String(s)].length * charW(scale);

function drawText(surf, text, x, y, scale, color) {
  let cx = x;
  for (const ch of String(text)) {
    surf.char(ch, cx, y, scale, color);
    cx += charW(scale);
  }
  return cx;
}

/** Potong teks biar nggak keluar kartu. */
function clip(text, maxW, scale) {
  const max = Math.floor(maxW / charW(scale));
  const s = String(text);
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)) + '…';
}

const hex = (c) => {
  const n = typeof c === 'number' ? c : parseInt(String(c || '').replace('#', ''), 16);
  if (!Number.isFinite(n)) return [88, 101, 242, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
};

const tanggal = (d) => {
  if (!d) return '-';
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getDate()} ${bulan[x.getMonth()]} ${x.getFullYear()}`;
};

// ---------- kartu ----------

/**
 * @param {object} data
 *   nama, handle, banner (Buffer|null), avatar (Buffer|null),
 *   dibuat (Date), gabung (Date), roles [{name,color}], accent, catatan
 */
function render(data) {
  const bannerH = data.banner ? 320 : 170;
  const infoTop = bannerH + 86;
  const roles = data.roles || [];
  const badges = data.badges || [];

  // hitung tinggi: baris info + role chips (3 per baris)
  const baris = 4;
  const chipBaris = Math.ceil(roles.length / 3) || 0;
  const badgeBaris = Math.ceil(badges.length / 3) || 0;
  const H =
    infoTop +
    18 +
    baris * 40 +
    (chipBaris ? chipBaris * 56 + 30 : 0) +
    (badgeBaris ? badgeBaris * 56 + 30 : 0) +
    54;

  const surf = new Surface(W, H);
  surf.fill(0, 0, W, H, C.bg);

  // banner
  if (data.banner) {
    cover(surf, data.banner, 0, 0, W, bannerH);
    // scrim biar transisi ke panel bawah halus
    for (let i = 0; i < 170; i++) {
      surf.veil(0, bannerH - 170 + i, W, 1, [11, 15, 26, Math.round((i / 170) * 255)]);
    }
  } else {
    // tanpa banner: strip kotak pixel warna aksen
    const acc = hex(data.accent);
    for (let x = 0; x < W; x += 24) {
      for (let y = 0; y < bannerH; y += 24) {
        const terang = ((x + y) / 24) % 2 === 0;
        const f = terang ? 0.55 : 0.15;
        surf.fill(x, y, Math.min(24, W - x), Math.min(24, bannerH - y), [
          Math.round(acc[0] * f), Math.round(acc[1] * f), Math.round(acc[2] * f), 255,
        ]);
      }
    }
  }

  // avatar
  const ax = PAD + AVATAR / 2;
  const ay = bannerH - 70;
  avatarCircle(surf, data.avatar, ax, ay, AVATAR / 2, 7);

  // nama & handle
  const tx = PAD + AVATAR + 40;
  const nama = clip(data.nama || 'Tanpa Nama', W - tx - PAD, 5);
  drawText(surf, nama, tx, bannerH - 34, 5, C.text);
  const handle = clip('@' + (data.handle || 'unknown'), W - tx - PAD, 2);
  drawText(surf, handle, tx, bannerH + 6, 2, C.dim);

  // garis pemisah
  surf.fill(PAD, infoTop - 30, W - PAD * 2, 2, C.line);

  // baris info
  const rows = [
    ['GABUNG SERVER', tanggal(data.gabung)],
    ['AKUN DIBUAT', tanggal(data.dibuat)],
    ['ID', String(data.id || '-')],
    ['CATATAN', data.catatan || 'penampakan profil • digambar zomai'],
  ];
  let y = infoTop;
  for (const [label, value] of rows) {
    drawText(surf, clip(label, 320, 2), PAD, y, 2, C.faint);
    drawText(surf, clip(value, W - PAD * 2 - 340, 2), PAD + 340, y, 2, C.text);
    y += 40;
  }

  // role chips
  if (roles.length) {
    y += 6;
    drawText(surf, 'ROLE', PAD, y, 2, C.faint);
    y += 34;
    let cx = PAD;
    let cy = y;
    for (const role of roles.slice(0, 12)) {
      const teks = clip(role.name, 620, 2);
      const wChip = textW(teks, 2) + 62;
      if (cx + wChip > W - PAD) {
        cx = PAD;
        cy += 56;
      }
      // kotak chip + titik warna role
      surf.fill(cx, cy, wChip, 40, C.panel);
      surf.fill(cx, cy, 4, 40, hex(role.color));
      surf.fill(cx + 18, cy + 12, 16, 16, hex(role.color));
      drawText(surf, teks, cx + 44, cy + 12, 2, C.text);
      cx += wChip + 14;
    }
    y = cy + 56;
  }

  // badge akun (dari user flags Discord: Early Supporter, Verified Dev, dsb.)
  if (badges.length) {
    y += 6;
    drawText(surf, 'BADGE', PAD, y, 2, C.faint);
    y += 34;
    let cx = PAD;
    let cy = y;
    for (const label of badges.slice(0, 9)) {
      const teks = clip(label, 560, 2);
      const wChip = textW(teks, 2) + 40;
      if (cx + wChip > W - PAD) {
        cx = PAD;
        cy += 56;
      }
      surf.fill(cx, cy, wChip, 40, C.panel);
      surf.fill(cx, cy, wChip, 3, [240, 178, 50, 255]);
      drawText(surf, teks, cx + 20, cy + 12, 2, [240, 178, 50, 255]);
      cx += wChip + 14;
    }
  }

  return png.encode(W, H, surf.data);
}

module.exports = { render, W };
