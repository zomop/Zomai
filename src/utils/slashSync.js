/**
 * 🧩 Sinkronisasi slash command otomatis.
 *
 * Masalah yang diselesaikan: daftar slash command di Discord cuma berubah kalau
 * `npm run deploy` dijalankan manual. Jadi command baru (mis. `/hd`) bisa
 * kelihatan "nggak ada" di Discord padahal kodenya sudah jalan.
 *
 * Sekarang tiap bot nyala, daftar command di Discord dibandingkan dengan isi
 * folder `src/commands` — kalau beda, diperbarui otomatis.
 *
 * Aturan biar aman:
 *  - `owner.js` nggak pernah didaftarkan (hidden command, cuma lewat chat biasa)
 *  - kalau daftarnya SAMA, nggak ada request tulis ke Discord sama sekali
 *  - target registrasi ditebak dari yang sudah ada (guild vs global) supaya
 *    nggak muncul command dobel di guild yang sama
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

const DIR = path.join(__dirname, '..', 'commands');

/** Bentuk ringkas buat dibandingin — cuma field yang memengaruhi tampilan. */
function ringkas(c) {
  return {
    name: c.name,
    description: c.description,
    type: c.type ?? 1,
    options: c.options || [],
    default_member_permissions: c.default_member_permissions ?? null,
    dm_permission: c.dm_permission ?? null,
    nsfw: c.nsfw || false,
  };
}

const kunci = daftar => JSON.stringify((daftar || []).map(ringkas));

/** Baca semua command yang boleh tampil sebagai slash. */
function daftarSlash() {
  const out = [];
  const files = fs
    .readdirSync(DIR)
    .filter(f => f.endsWith('.js') && f !== 'owner.js')
    .sort();
  for (const file of files) {
    let mod;
    try {
      mod = require(path.join(DIR, file));
    } catch (e) {
      console.warn(`[slash] skip ${file}: ${e.message}`);
      continue;
    }
    if (!mod?.data) continue;
    const arr = Array.isArray(mod.data) ? mod.data : [mod.data];
    for (const builder of arr) {
      try {
        out.push(builder.toJSON());
      } catch (e) {
        console.warn(`[slash] builder ${file} gagal: ${e.message}`);
      }
    }
  }
  return out;
}

/** Cari tahu command yang sudah terdaftar itu global atau per-guild. */
async function pilihRoute(rest, appId, client) {
  const dariEnv = String(process.env.GUILD_ID || '').trim();
  if (dariEnv) {
    return { route: Routes.applicationGuildCommands(appId, dariEnv), target: `guild ${dariEnv} (env)` };
  }

  const global = await rest.get(Routes.applicationCommands(appId)).catch(() => null);
  if (Array.isArray(global) && global.length) {
    return { route: Routes.applicationCommands(appId), target: 'global', sekarang: global };
  }

  const guildIds = [...(client?.guilds?.cache?.keys?.() || [])].slice(0, 3);
  for (const id of guildIds) {
    const isi = await rest.get(Routes.applicationGuildCommands(appId, id)).catch(() => null);
    if (Array.isArray(isi) && isi.length) {
      return { route: Routes.applicationGuildCommands(appId, id), target: `guild ${id}`, sekarang: isi };
    }
  }

  return { route: Routes.applicationCommands(appId), target: 'global (belum ada)', sekarang: [] };
}

/**
 * Bandingkan & perbarui kalau perlu.
 * @returns {Promise<{ok:boolean,status:string,jumlah?:number,target?:string,reason?:string}>}
 */
async function sync(client, { force = false } = {}) {
  const token = String(process.env.DISCORD_TOKEN || '').trim();
  const appId = String(client?.application?.id || process.env.CLIENT_ID || '').trim();
  if (!token) return { ok: false, status: 'skip', reason: 'token kosong' };
  if (!appId) return { ok: false, status: 'skip', reason: 'application id nggak ketemu' };

  let daftar;
  try {
    daftar = daftarSlash();
  } catch (e) {
    return { ok: false, status: 'gagal', reason: e.message };
  }
  if (!daftar.length) return { ok: false, status: 'skip', reason: 'nggak ada command' };

  const rest = new REST({ version: '10' }).setToken(token);

  const hasilGuildSync = [];

  try {
    const { route, target, sekarang } = await pilihRoute(rest, appId, client);

    let status = 'sama';
    if (force || !Array.isArray(sekarang) || kunci(sekarang) !== kunci(daftar)) {
      await rest.put(route, { body: daftar });
      status = 'diperbarui';
    }

    // Command global bisa butuh ~1 jam buat muncul. Command per-guild muncul
    // SEGERA, dan yang nama-nya sama menimpa versi global (nggak jadi dobel).
    // Jadi tiap nyala, kita pasang juga ke guild yang diikuti bot (maks 2).
    const sudah = String(target).startsWith('guild ') ? String(target).split(' ')[1] : null;
    const guildIds = [...(client?.guilds?.cache?.keys?.() || [])].slice(0, 2).filter(id => id !== sudah);
    for (const guildId of guildIds) {
      try {
        await rest.put(Routes.applicationGuildCommands(appId, guildId), { body: daftar });
        hasilGuildSync.push(guildId);
      } catch (e) {
        console.warn(`[slash] guild ${guildId} gagal: ${e.message}`);
      }
    }

    return { ok: true, status, jumlah: daftar.length, target, guild: hasilGuildSync };
  } catch (e) {
    return { ok: false, status: 'gagal', reason: e.message, guild: hasilGuildSync };
  }
}

module.exports = { sync, daftarSlash, kunci, ringkas, DIR };
