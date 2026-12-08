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
      // px/py = posisi di kartu (bukan ox/oy — itu titik mulai gambar sumber,
      // bisa negatif kalau gambarnya lebih lebar dari kotaknya)
      const px = Math.round(x + xx);
      const py = Math.round(y + yy);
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
function avatarCircle(surf, img, cx, cy, r, ring, ringColor = [11, 15, 26, 255]) {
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
        surf.data[p] = ringColor[0];
        surf.data[p + 1] = ringColor[1];
        surf.data[p + 2] = ringColor[2];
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

// ---------- bentuk ----------

/** Kotak bersudut tumpul (anti-alias kasar, cukup buat kartu). */
function roundRect(surf, x, y, w, h, r, color) {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const w1 = Math.round(w);
  const h1 = Math.round(h);
  const rad = Math.max(0, Math.min(Math.floor(Math.min(w1, h1) / 2), Math.round(r)));
  for (let yy = 0; yy < h1; yy++) {
    const py = y0 + yy;
    if (py < 0 || py >= surf.h) continue;
    for (let xx = 0; xx < w1; xx++) {
      let dx = 0;
      let dy = 0;
      if (xx < rad) dx = rad - xx;
      else if (xx >= w1 - rad) dx = xx - (w1 - rad - 1);
      if (yy < rad) dy = rad - yy;
      else if (yy >= h1 - rad) dy = yy - (h1 - rad - 1);
      if (dx && dy && dx * dx + dy * dy > rad * rad) continue;
      const px = x0 + xx;
      if (px < 0 || px >= surf.w) continue;
      const p = (py * surf.w + px) * 4;
      surf.data[p] = color[0];
      surf.data[p + 1] = color[1];
      surf.data[p + 2] = color[2];
      surf.data[p + 3] = color[3];
    }
  }
}

/** Bulatan penuh (buat titik warna role). */
function dot(surf, cx, cy, r, color) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const px = cx + x;
      const py = cy + y;
      if (px < 0 || py < 0 || px >= surf.w || py >= surf.h) continue;
      const p = (py * surf.w + px) * 4;
      surf.data[p] = color[0];
      surf.data[p + 1] = color[1];
      surf.data[p + 2] = color[2];
      surf.data[p + 3] = 255;
    }
  }
}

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

// =====================================================================
//  Kartu profil VERTIKAL (gaya halaman profil Discord di HP)
//  Layout: banner → avatar → nama+username → badge → panel info →
//  daftar role (gaya baris "Connections") → footer.
//
//  Sengaja TERANG (seperti tema terang Discord), bukan kartu gelap.
// =====================================================================

const LW = 780;
const LPAD = 40;

const L = {
  bg: [242, 243, 248, 255],
  card: [255, 255, 255, 255],
  line: [228, 230, 238, 255],
  text: [28, 31, 40, 255],
  dim: [106, 114, 130, 255],
  faint: [150, 157, 170, 255],
  goldBg: [255, 246, 228, 255],
  gold: [150, 100, 12, 255],
  white: [255, 255, 255, 255],
};

/** Warna teks nama: pakai warna role, tapi dijaga tetap kebaca di latar terang. */
function warnaNama(accent) {
  const c = hex(accent);
  const terang = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;
  if (terang > 190) return [Math.round(c[0] * 0.55), Math.round(c[1] * 0.5), Math.round(c[2] * 0.75), 255];
  if (terang < 40) return [70, 74, 96, 255];
  return c;
}

/**
 * Kartu profil vertikal — versi ringkas (nggak sepanjang versi pertama).
 *
 * @param {object} data
 *   nama, handle, id, banner, avatar, dibuat, gabung, roles, badges, accent,
 *   guild (nama server), voice (nama voice channel), catatan, bot
 */
function renderProfil(data) {
  const roles = (data.roles || []).slice(0, 5);
  const sisaRole = Math.max(0, (data.roles || []).length - roles.length);
  const badges = (data.badges || []).slice(0, 4);
  const accent = hex(data.accent);

  const bannerH = data.banner ? 280 : 170;
  const AV = 132;
  const ax = LPAD + AV / 2;
  const ay = bannerH - 34;

  const info = [
    ['MEMBER SEJAK', data.gabung ? tanggal(data.gabung) : '—'],
    ['AKUN DIBUAT', tanggal(data.dibuat)],
  ];
  if (data.voice) info.push(['SEDANG DI VOICE', data.voice]);
  info.push(['ID', String(data.id || '—')]);

  const rowH = 86;
  const infoH = info.length * rowH + 32;
  const roleRowH = 70;
  const roleH = roles.length ? roles.length * roleRowH + 32 : 0;

  // --- tinggi total ---
  const nameY = bannerH + 52;
  const handleY = nameY + 46;
  const badgeY = handleY + 40;
  const infoTop = (badges.length ? badgeY + 38 : handleY + 18) + 30;
  const roleTitleY = infoTop + infoH + 30;
  const roleTop = roleTitleY + 34;
  const H = Math.round(roleTop + roleH + (sisaRole ? 40 : 0) + 62);

  const surf = new Surface(LW, H);
  surf.fill(0, 0, LW, H, L.bg);

  // --- banner ---
  if (data.banner) {
    cover(surf, data.banner, 0, 0, LW, bannerH);
    for (let i = 0; i < 70; i++) {
      surf.veil(0, bannerH - 70 + i, LW, 1, [242, 243, 248, Math.round((i / 70) * 200)]);
    }
  } else {
    for (let x = 0; x < LW; x += 20) {
      for (let yy = 0; yy < bannerH; yy += 20) {
        const terang = ((x + yy) / 20) % 2 === 0;
        const f = terang ? 0.26 : 0.14;
        surf.fill(x, yy, Math.min(20, LW - x), Math.min(20, bannerH - yy), [
          Math.round(accent[0] * f + 255 * (1 - f)),
          Math.round(accent[1] * f + 255 * (1 - f)),
          Math.round(accent[2] * f + 255 * (1 - f)),
          255,
        ]);
      }
    }
  }

  // --- avatar (cincin putih, nggak nabrak nama) ---
  avatarCircle(surf, data.avatar, ax, ay, AV / 2, 7, L.white);

  // --- nama & handle ---
  const nama = clip(data.nama || 'Tanpa Nama', LW - LPAD * 2, 4);
  drawText(surf, nama, LPAD, nameY, 4, warnaNama(data.accent));

  const handleTeks = clip('@' + (data.handle || 'unknown') + (data.bot ? '  •  BOT' : ''), LW - LPAD * 2, 2);
  drawText(surf, handleTeks, LPAD, handleY, 2, L.dim);

  // --- badge ---
  if (badges.length) {
    let bx = LPAD;
    for (const label of badges) {
      const teks = clip(label, 360, 2);
      const wChip = textW(teks, 2) + 34;
      if (bx + wChip > LW - LPAD) break;
      roundRect(surf, bx, badgeY, wChip, 38, 12, L.goldBg);
      drawText(surf, teks, bx + 17, badgeY + 11, 2, L.gold);
      bx += wChip + 10;
    }
  }

  // --- panel info ---
  roundRect(surf, LPAD, infoTop, LW - LPAD * 2, infoH, 20, L.card);
  for (let i = 0; i < info.length; i++) {
    const [label, value] = info[i];
    const ry = infoTop + 16 + i * rowH;
    drawText(surf, clip(label, 420, 2), LPAD + 24, ry, 2, L.faint);
    drawText(surf, clip(String(value), LW - LPAD * 2 - 48, 3), LPAD + 24, ry + 32, 3, L.text);
    if (i < info.length - 1) surf.fill(LPAD + 24, ry + rowH - 18, LW - LPAD * 2 - 48, 1, L.line);
  }

  // --- daftar role (gaya baris "Connections") ---
  if (roles.length) {
    drawText(surf, 'ROLE', LPAD + 4, roleTitleY, 2, L.faint);
    roundRect(surf, LPAD, roleTop, LW - LPAD * 2, roleH, 20, L.card);
    for (let i = 0; i < roles.length; i++) {
      const r = roles[i];
      const ry = roleTop + 16 + i * roleRowH;
      dot(surf, LPAD + 46, ry + 26, 12, hex(r.color));
      drawText(surf, clip(r.name, LW - LPAD * 2 - 170, 3), LPAD + 76, ry + 14, 3, L.text);
      const panah = textW('>', 3);
      drawText(surf, '>', LW - LPAD - 30 - panah, ry + 14, 3, L.faint);
      if (i < roles.length - 1) surf.fill(LPAD + 76, ry + roleRowH - 12, LW - LPAD * 2 - 106, 1, L.line);
    }
  }

  if (sisaRole) {
    drawText(surf, `+ ${sisaRole} role lain`, LPAD + 4, roleTop + roleH + 10, 2, L.faint);
  }

  // --- footer ---
  const kaki = [data.guild || null, 'zomai hd'].filter(Boolean).join('  •  ');
  drawText(surf, clip(kaki, LW - LPAD * 2, 2), LPAD, H - 40, 2, L.faint);

  return png.encode(LW, H, surf.data);
}

module.exports = { render, renderProfil, W, LW };

