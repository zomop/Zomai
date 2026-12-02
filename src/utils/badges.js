/**
 * 🏅 Badge PNG (emoji aplikasi Discord).
 *
 * File PNG ada di `assets/badges/*.png` (128×128, transparan).
 * Di-upload sekali sebagai **application emoji** lewat REST → hasilnya `<:nama:id>`
 * yang bisa dipakai di embed mana pun (server mana saja, termasuk DM), jadi
 * badge di profil kelihatan kayak ikon PNG, bukan emoji teks biasa.
 *
 * Kalau belum di-upload / gagal, otomatis balik ke emoji teks biasa.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const API = 'https://discord.com/api/v10';
const DIR = path.join(process.cwd(), 'assets', 'badges');

/** name (tanpa .png) → emoji fallback teks */
const FALLBACK = {
  founder: '👑',
  developer: '🛠️',
  collector: '🔒',
  naga: '🐉',
  veteran: '🎖️',
  sultan: '💰',
};

const cache = new Map(); // name → id aplikasi emoji
let loadedAt = 0;

function headers() {
  return {
    Authorization: `Bot ${process.env.DISCORD_TOKEN || ''}`,
    'Content-Type': 'application/json',
    'User-Agent': 'ZomaiBot/1.0',
  };
}

function appId(client) {
  return client?.application?.id || process.env.CLIENT_ID || '';
}

/** Ambil daftar emoji aplikasi (di-cache 10 menit). */
async function refresh(client, force = false) {
  if (!force && Date.now() - loadedAt < 10 * 60 * 1000) return cache;
  const id = appId(client);
  if (!id) return cache;
  try {
    const res = await fetch(`${API}/applications/${id}/emojis`, { headers: headers() });
    if (!res.ok) return cache;
    const body = await res.json();
    const items = Array.isArray(body.items) ? body.items : [];
    cache.clear();
    for (const e of items) {
      const name = String(e.name || '').replace(/^z_/, '');
      cache.set(name, e.id);
    }
    loadedAt = Date.now();
  } catch {}
  return cache;
}

/** `<:nama:id>` kalau udah ke-upload, kalau belum → emoji teks. */
async function badge(client, name) {
  await refresh(client);
  const id = cache.get(name);
  if (id) return `<:z_${name}:${id}>`;
  return FALLBACK[name] || '🏅';
}

/** Versi sinkron (pakai cache, tanpa fetch) — buat tempat yang nggak bisa await. */
function badgeSync(name) {
  const id = cache.get(name);
  return id ? `<:z_${name}:${id}>` : FALLBACK[name] || '🏅';
}

/** Upload semua PNG di assets/badges → application emoji. */
async function install(client) {
  const id = appId(client);
  if (!id) return { ok: false, reason: 'application id nggak ketemu' };
  if (!process.env.DISCORD_TOKEN) return { ok: false, reason: 'token kosong' };
  if (!fs.existsSync(DIR)) return { ok: false, reason: 'folder assets/badges nggak ada' };

  await refresh(client, true);
  const hasil = [];

  for (const file of fs.readdirSync(DIR)) {
    if (!/\.png$/i.test(file)) continue;
    const name = `z_${path.basename(file, path.extname(file)).toLowerCase()}`;
    const plain = name.slice(2);

    if (cache.has(plain)) {
      hasil.push({ name: plain, status: 'sudah ada' });
      continue;
    }

    const buf = fs.readFileSync(path.join(DIR, file));
    if (buf.length > 256 * 1024) {
      hasil.push({ name: plain, status: 'kegedean (>256KB)' });
      continue;
    }

    try {
      const res = await fetch(`${API}/applications/${id}/emojis`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ name, image: `data:image/png;base64,${buf.toString('base64')}` }),
      });
      if (res.ok) {
        const e = await res.json();
        cache.set(plain, e.id);
        hasil.push({ name: plain, status: 'baru di-upload ✅' });
      } else {
        const txt = await res.text().catch(() => '');
        hasil.push({ name: plain, status: `gagal ${res.status} ${txt.slice(0, 60)}` });
      }
    } catch (err) {
      hasil.push({ name: plain, status: 'error ' + err.message });
    }
  }

  loadedAt = Date.now();
  return { ok: true, hasil };
}

module.exports = { badge, badgeSync, refresh, install, FALLBACK, DIR };
