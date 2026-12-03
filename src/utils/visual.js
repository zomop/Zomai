/**
 * 🎨 Lapisan visual — satu set ikon pixel art buat SEMUA permukaan bot.
 *
 * Masalah lama: tiap command pakai emoji berbeda-beda (🪙 💰 🎣 🐟 🛒), ada yang
 * badge PNG, ada yang emoji teks → kelihatan nggak konsisten.
 *
 * Solusi: semua emoji "resmi" dipetakan ke satu nama ikon (`coin`, `fish`, ...),
 * ikonnya file PNG di `assets/icons/` (dibuat `tools/make-icons.py`), lalu
 * di-upload sekali sebagai **application emoji** → bisa dipakai di mana pun
 * (server mana pun, DM, judul embed, isi field, footer).
 *
 * Semua fungsi render di sini SINKRON (pakai cache), biar gampang dipanggil
 * di tengah-tengah command yang sudah async.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const API = 'https://discord.com/api/v10';
const DIR = path.join(__dirname, '..', '..', 'assets', 'icons');

/** emoji → nama ikon. Ini "kontrak" satu-satunya: mau ganti rupa ikon, ganti PNG-nya. */
const MAP = {
  // uang & barang
  '🪙': 'coin', '💰': 'coin', '💵': 'coin', '💸': 'coin',
  '💎': 'gem',
  '🐟': 'fish', '🎣': 'fish', '🐠': 'fish', '🐡': 'fish', '🦐': 'fish',
  '⛏': 'pickaxe', '🛠': 'pickaxe', '🔨': 'pickaxe',
  '🪓': 'axe', '🪵': 'axe',
  '🎒': 'bag', '📦': 'bag', '💼': 'bag',
  '🛒': 'shop', '🏪': 'shop',
  // status & pangkat
  '👑': 'crown', '🐉': 'dragon', '⭐': 'star', '🌟': 'star', '✨': 'star',
  '🏆': 'trophy', '🏅': 'medal', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal',
  '🎫': 'ticket', '🛡': 'shield', '🔰': 'shield',
  '🔥': 'flame', '🌱': 'leaf', '🌿': 'leaf', '🍃': 'leaf',
  '✅': 'check', '☑': 'check',
  // UI
  '🎁': 'gift',
  '🔒': 'lock', '🔐': 'lock', '🔓': 'lock',
  '👤': 'person',
  '❌': 'cross', '✖': 'cross', '❎': 'cross',
  '⚠': 'warning', '🚫': 'warning',
  '⚡': 'bolt',
  '🖼': 'frame', '📸': 'frame',
  '👥': 'users',
  '🐙': 'octo',
  '🔊': 'speaker', '🔔': 'speaker', '📢': 'speaker',
  '📅': 'calendar', '🗓': 'calendar',
  '🎮': 'gamepad', '🎲': 'gamepad', '🕹': 'gamepad',
  '⏰': 'clock', '⏳': 'clock', '🕐': 'clock', '🕒': 'clock',
  '❓': 'question', '❔': 'question',
  '🤖': 'robot',
  '🔗': 'link',
  '🎉': 'party', '🎊': 'party',
  '📊': 'chart', '📈': 'chart',
  '🚀': 'rocket',
  '📍': 'pin',
  '📚': 'book', '📖': 'book',
  '🎨': 'party',
  '🎯': 'pin', '🏹': 'pin', '📌': 'pin',
  '🪨': 'pickaxe', '💠': 'gem', '🔷': 'gem',
};

const cache = new Map(); // nama → id emoji aplikasi
let loadedAt = 0;

function appId(client) {
  return client?.application?.id || process.env.CLIENT_ID || '';
}

function headers() {
  return {
    Authorization: `Bot ${process.env.DISCORD_TOKEN || ''}`,
    'Content-Type': 'application/json',
    'User-Agent': 'ZomaiBot/1.0',
  };
}

/** Mode pakai ikon: 'off' (semua emoji biasa) | 'founder' (cuma founder) | 'all' */
function mode() {
  const m = String(process.env.VISUAL_MODE || 'off').toLowerCase();
  return ['off', 'founder', 'all'].includes(m) ? m : 'off';
}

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
      const name = String(e.name || '');
      if (name.startsWith('z_i_')) cache.set(name.slice(4), e.id);
    }
    loadedAt = Date.now();
  } catch {}
  return cache;
}

/** Upload semua PNG di assets/icons → application emoji (idempoten). */
async function install(client) {
  const id = appId(client);
  if (!id) return { ok: false, reason: 'application id nggak ketemu' };
  if (!process.env.DISCORD_TOKEN) return { ok: false, reason: 'token kosong' };
  if (!fs.existsSync(DIR)) return { ok: false, reason: 'folder assets/icons nggak ada' };

  await refresh(client, true);
  const hasil = [];

  for (const file of fs.readdirSync(DIR)) {
    if (!/\.png$/i.test(file) || file === 'preview.png') continue;
    const name = `z_i_${path.basename(file, '.png').toLowerCase()}`;
    const plain = name.slice(4);
    if (cache.has(plain)) {
      hasil.push({ name: plain, status: 'sudah ada' });
      continue;
    }
    const buf = fs.readFileSync(path.join(DIR, file));
    if (buf.length > 256 * 1024) {
      hasil.push({ name: plain, status: 'kegedean' });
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
        hasil.push({ name: plain, status: 'baru ✅' });
      } else {
        hasil.push({ name: plain, status: `gagal ${res.status}` });
      }
    } catch (err) {
      hasil.push({ name: plain, status: 'error ' + err.message });
    }
  }
  loadedAt = Date.now();
  return { ok: true, hasil };
}

/** Tag `<:z_i_coin:id>` kalau udah ke-upload, kalau belum → emoji aslinya. */
function tag(emojiName) {
  const id = cache.get(emojiName);
  return id ? `<:z_i_${emojiName}:${id}>` : null;
}

/** Ganti semua emoji yang dipetakan di sebuah string. */
function str(text) {
  if (typeof text !== 'string' || !text) return text;
  return text.replace(/([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}])[\u{FE0F}\u{FE0E}]?/gu, (match, base) => {
    const name = MAP[base];
    if (!name) return match;
    return tag(name) || match;
  });
}

/** Render satu payload (content + embeds) jadi versi ber-ikon pixel. */
function render(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  const out = { ...payload };
  if (typeof out.content === 'string') out.content = str(out.content);
  if (Array.isArray(out.embeds)) {
    out.embeds = out.embeds.map(emb => {
      const data = emb?.data ? emb.data : emb; // EmbedBuilder atau objek biasa
      const next = { ...data };
      if (next.title) next.title = str(next.title);
      if (next.description) next.description = str(next.description);
      if (next.footer?.text) next.footer = { ...next.footer, text: str(next.footer.text) };
      if (next.author?.name) next.author = { ...next.author, name: str(next.author.name) };
      if (Array.isArray(next.fields)) {
        next.fields = next.fields.map(f => ({ ...f, name: str(f.name), value: str(f.value) }));
      }
      return next; // selalu objek embed biasa, aman dikirim ke Discord
    });
  }
  return out;
}

/** Buat user ini pakai ikon? (founder preview / mode global) */
async function forUser(client, userId) {
  const m = mode();
  if (m === 'all') return true;
  if (m !== 'founder') return false;
  try {
    const owner = require('./owner');
    return await owner.isOwner(client, userId);
  } catch {
    return false;
  }
}

module.exports = { MAP, mode, refresh, install, tag, str, render, forUser, DIR };
