/**
 * 🃏 Kartu PNG — biar tampilan bot nggak ikut-ikutan tema transparan client.
 *
 * Embed Discord nggak bisa dikasih background (cuma warna aksen), jadi kalau
 * client-nya pakai tema transparan, wallpaper server nembus ke dalam kartu.
 * Solusinya: kartunya digambar sendiri di sini lalu dikirim sebagai gambar.
 *
 * Semua isi kartu berasal dari embed yang sudah dirender `visual.render()`,
 * jadi teks & ikonnya sama persis dengan versi embed — cuma tampilannya
 * yang dijamin identik di HP, web, dan server mana pun.
 *
 * Zero dependency: font bitmap (`pixelfont.js`) + codec PNG (`png.js`) +
 * 62 ikon pixel di `assets/icons/`.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { SIZE: GLYPH, glyph } = require('./pixelfont');
const png = require('./png');

const SCALE = 2;          // glyph 8px → 16px di layar
const TITLE_SCALE = 3;    // judul 24px
const WIDTH = 880;
const PAD = 34;
const ACCENT_W = 6;
const LINE_GAP = 10;
const ICON_DIR = path.join(__dirname, '..', '..', 'assets', 'icons');

const C = {
  bg: [14, 18, 32, 255],
  card: [21, 27, 43, 255],
  grid: [26, 33, 51, 255],
  edge: [32, 41, 62, 255],
  text: [238, 242, 255, 255],
  dim: [143, 160, 189, 255],
  faint: [96, 110, 138, 255],
  label: [143, 214, 255, 255],
};

const iconCache = new Map();
function icon(name) {
  if (!iconCache.has(name)) {
    let img = null;
    try {
      img = png.decode(fs.readFileSync(path.join(ICON_DIR, name + '.png')));
    } catch {
      img = null;
    }
    iconCache.set(name, img);
  }
  return iconCache.get(name);
}

const TAG = /<a?:z_i_([a-z_]+):\d+>/g;

/** Teks → potongan teks & ikon. */
function stamp(ts, style) {
  const d = new Date(Number(ts) * 1000);
  if (Number.isNaN(d.getTime())) return '';
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tgl = `${d.getUTCDate()} ${bulan[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return tgl;
}

function parse(raw) {
  const text = String(raw)
    .replace(/<t:(\d+)(?::([tTdDfFR]))?>/g, (_, ts, style) => stamp(ts, style))
    .replace(/\*\*|__|~~|`/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
  const items = [];
  let pos = 0;
  const re = new RegExp(TAG.source, 'g');
  let m;
  while ((m = re.exec(text))) {
    if (m.index > pos) items.push({ t: text.slice(pos, m.index) });
    items.push({ icon: m[1] });
    pos = m.index + m[0].length;
  }
  if (pos < text.length) items.push({ t: text.slice(pos) });
  return items.length ? items : [{ t: '' }];
}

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

  /** Tempel ikon 32×32 ke ukuran `size` (nearest neighbour, tetap tajam). */
  blit(img, x, y, size) {
    if (!img) return;
    const s = img.width / size;
    for (let yy = 0; yy < size; yy++) {
      const sy = Math.min(img.height - 1, Math.floor(yy * s));
      for (let xx = 0; xx < size; xx++) {
        const sx = Math.min(img.width - 1, Math.floor(xx * s));
        const sp = (sy * img.width + sx) * 4;
        const a = img.data[sp + 3];
        if (!a) continue;
        const dx = Math.round(x) + xx;
        const dy = Math.round(y) + yy;
        if (dx < 0 || dy < 0 || dx >= this.w || dy >= this.h) continue;
        const dp = (dy * this.w + dx) * 4;
        if (a === 255) {
          this.data[dp] = img.data[sp];
          this.data[dp + 1] = img.data[sp + 1];
          this.data[dp + 2] = img.data[sp + 2];
          this.data[dp + 3] = 255;
        } else {
          const inv = 255 - a;
          this.data[dp] = (img.data[sp] * a + this.data[dp] * inv) / 255;
          this.data[dp + 1] = (img.data[sp + 1] * a + this.data[dp + 1] * inv) / 255;
          this.data[dp + 2] = (img.data[sp + 2] * a + this.data[dp + 2] * inv) / 255;
          this.data[dp + 3] = 255;
        }
      }
    }
  }

  /** Satu karakter font pixel. */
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

const charW = scale => GLYPH * scale;
const textW = (s, scale) => String(s).length * charW(scale);
const itemW = (it, scale) => (it.icon ? Math.round(charW(scale) * 1.25) : textW(it.t, scale));

/** Bungkus potongan jadi baris, ikon dihitung lebarnya sendiri. */
function wrap(items, maxW, scale) {
  const lines = [];
  let cur = [];
  let curW = 0;
  const push = () => {
    if (cur.length) lines.push(cur);
    cur = [];
    curW = 0;
  };
  for (const it of items) {
    if (!it.icon && it.t && it.t.trim() === '') {
      // spasi sengaja (mis. pemisah nama field & nilai) → jangan dipecah
      const w = textW(it.t, scale);
      if (curW + w > maxW && cur.length) push();
      cur.push(it);
      curW += w;
      continue;
    }
    if (it.icon) {
      const w = itemW(it, scale);
      if (curW + w > maxW) push();
      cur.push(it);
      curW += w + 4;
      continue;
    }
    const words = it.t.split(/(\s+)/).filter(w => w !== '');
    for (const word of words) {
      const w = textW(word, scale);
      if (word.trim() === '') {
        cur.push({ t: word });
        curW += w;
        continue;
      }
      if (curW + w > maxW && curW > 0) push();
      cur.push({ t: word });
      curW += w;
    }
  }
  push();
  return lines.length ? lines : [[]];
}

function firstText(items) {
  for (const it of items) if (!it.icon && it.t) return it.t.trimStart();
  return '';
}

function drawLine(surf, line, x, y, scale, color) {
  let cx = x;
  for (const it of line) {
    if (it.icon) {
      const size = Math.round(charW(scale) * 1.25);
      surf.blit(icon(it.icon), cx, y - Math.round((size - charW(scale)) * 0.35), size);
      cx += size + 4;
      continue;
    }
    for (const ch of it.t) {
      surf.char(ch, cx, y, scale, it.c || color);
      cx += charW(scale);
    }
  }
  return cx;
}

function hexToRgba(hex, fallback) {
  const n = typeof hex === 'number' ? hex : parseInt(String(hex || '').replace('#', ''), 16);
  if (!Number.isFinite(n)) return fallback;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Susun "baris" logis dari embed → tinggi kartu bisa dihitung dulu. */
function buildRows(embed, maxW) {
  const rows = [];
  const add = (kind, items, scale, color) => {
    const lines = wrap(items, maxW, scale);
    const hang = lines.length > 1 && /^[▸•·]/.test(firstText(items)) ? charW(scale) * 2 : 0;
    lines.forEach((line, i) => {
      if (i > 0 && hang) line.unshift({ t: ' '.repeat(hang / charW(scale)) });
      rows.push({ kind, line, scale, color });
    });
  };

  if (embed.author?.name) add('author', parse(embed.author.name), SCALE, C.faint);
  if (embed.title) add('title', parse(embed.title), TITLE_SCALE, C.text);
  if (embed.description) {
    for (const para of String(embed.description).split('\n')) {
      if (!para.trim()) {
        rows.push({ kind: 'gap', line: [], scale: SCALE, color: C.dim });
        continue;
      }
      add('desc', parse(para), SCALE, C.text);
    }
  }
  for (const f of embed.fields || []) {
    const name = parse(f.name).map(i => ({ ...i, c: C.label }));
    const pad = { t: '   ', c: C.label };
    String(f.value)
      .split('\n')
      .forEach((line, i) => {
        const isi = i === 0 ? [...name, pad, ...parse(line)] : [pad, ...parse(line)];
        add('field', isi, SCALE, C.text);
      });
  }
  if (embed.footer?.text) add('footer', parse(embed.footer.text), SCALE, C.faint);
  return rows;
}

const rowH = row => (row.kind === 'title' ? charW(TITLE_SCALE) + 12 : row.kind === 'gap' ? 10 : charW(SCALE) + 10);

/** Render satu embed jadi kartu PNG. */
function renderEmbed(embed) {
  const accent = hexToRgba(embed.color, [88, 101, 242, 255]);
  const innerW = WIDTH - PAD * 2 - ACCENT_W;

  // ikon di judul lebih besar → ruang teks dikurangi sedikit biar aman
  const rows = buildRows(embed, innerW - 8);

  const punyaGambar = Boolean(embed.image?.url || embed.thumbnail?.url);
  let h = PAD + 10 + (punyaGambar ? 46 : 0);
  for (const r of rows) h += rowH(r);
  h += PAD - 6;
  if (embed.title) h += 14;

  const surf = new Surface(WIDTH, Math.max(120, Math.round(h)));
  surf.fill(0, 0, WIDTH, surf.h, C.bg);

  // grid pixel halus
  for (let x = 0; x < WIDTH; x += 24) surf.fill(x, 0, 1, surf.h, C.grid);
  for (let y = 0; y < surf.h; y += 24) surf.fill(0, y, WIDTH, 1, C.grid);

  // panel kartu + garis aksen + tepi
  surf.fill(0, 0, WIDTH, surf.h, C.card);
  for (let y = 0; y < surf.h; y += 24) surf.fill(0, y, WIDTH, 1, C.grid);
  for (let x = 0; x < WIDTH; x += 24) surf.fill(x, 0, 1, surf.h, C.grid);
  surf.fill(0, 0, ACCENT_W, surf.h, accent);
  surf.fill(0, 0, WIDTH, 2, C.edge);
  surf.fill(0, surf.h - 2, WIDTH, 2, C.edge);

  let y = PAD;
  if (punyaGambar) {
    // pengganti banner: strip kotak-kotak pixel warna aksen
    const stripH = 34;
    for (let bx = ACCENT_W + PAD; bx < WIDTH - PAD; bx += 17) {
      for (let by = 0; by < stripH; by += 17) {
        const terang = ((bx + by) / 17) % 2 === 0;
        const campur = (c, target, f) => Math.round(c + (target - c) * f);
        const c = terang
          ? [campur(accent[0], 255, 0.45), campur(accent[1], 255, 0.45), campur(accent[2], 255, 0.45), 255]
          : [campur(accent[0], 0, 0.45), campur(accent[1], 0, 0.45), campur(accent[2], 0, 0.45), 255];
        surf.fill(bx, PAD + by, Math.min(17, WIDTH - PAD - bx), Math.min(17, stripH - by), c);
      }
    }
    y += stripH + 12;
  }
  const x0 = ACCENT_W + PAD;
  let titleDrawn = false;

  for (const row of rows) {
    if (row.kind === 'gap') {
      y += 10;
      continue;
    }
    drawLine(surf, row.line, x0 + (row.kind === 'fname' ? 0 : 0), y, row.scale, row.color);
    if (row.kind === 'title' && !titleDrawn) {
      titleDrawn = true;
      const ly = y + charW(TITLE_SCALE) + 8;
      surf.fill(x0, ly, 64, 4, accent);
      y = ly + 14;
      continue;
    }
    y += rowH(row);
  }

  return png.encode(surf.w, surf.h, surf.data);
}


/**
 * Ubah payload balasan (embed) jadi kartu PNG.
 *
 * Dipakai otomatis oleh `private.js` waktu mode visual nyala, jadi SEMUA
 * command ikut jadi kartu tanpa perlu diubah satu-satu.
 *
 * Dilewati (balik apa adanya) kalau:
 *  - nggak ada embed (balasan teks biasa)
 *  - payload udah punya lampiran sendiri (mis. banner, bukti gambar)
 *  - embed-nya punya image/thumbnail (fotonya nggak bisa ditempel ke kartu)
 */
function toPayload(payload, AttachmentBuilder) {
  const embeds = (payload?.embeds || []).map(e => (e && e.data ? e.data : e));
  if (!embeds.length || embeds.length > 10) return payload;
  if ((payload.files || []).length) return payload;
  // embed yang punya gambar (mis. banner GIF) tetap jadi kartu — gambarnya
  // diganti strip pixel di header, biar gayanya nggak campur.

  const files = [];
  for (let i = 0; i < embeds.length; i++) {
    try {
      files.push(new AttachmentBuilder(renderEmbed(embeds[i]), { name: `zomai-${i + 1}.png` }));
    } catch (err) {
      return payload; // render gagal → pakai embed biasa, jangan sampai blank
    }
  }
  const { embeds: _buang, ...rest } = payload;
  return { ...rest, files, attachments: [] };
}

module.exports = { renderEmbed, toPayload, WIDTH };
