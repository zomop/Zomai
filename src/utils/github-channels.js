/**
 * Simpan channel notifikasi GitHub per-server (multi-server support)
 * File: data/github-channels.json  → { "channels": { "<guildId>": { "channelId": "...", "repo": "owner/repo" } } }
 *
 * Sejak audit keamanan: data ini lewat `Store` (bukan fs mentah) supaya
 *   1. ikut TERENKRIPSI di repo publik (AES-256-GCM, sama kayak data ekonomi),
 *   2. BENAR-BENAR tersimpan — dulu nulis ke filesystem runner Actions yang
 *      ke-reset tiap sesi, jadi konfigurasi server hilang tiap ≤5 jam 45 menit.
 *
 * API sengaja tetap sinkron buat pembaca (cache di memori); penulis async.
 * Panggil `await ready()` dulu kalau mau dijamin cache-nya udah keisi.
 */
'use strict';

const { Store } = require('./store');

const store = new Store('data/github-channels.json', { channels: {} });

let loading = null;

function migrateLegacy() {
  const d = store.data;
  if (!d.channels || typeof d.channels !== 'object') d.channels = {};
  // format lama: { "<guildId>": { channelId, repo } } di level atas
  const legacyKeys = Object.keys(d).filter(k => k !== 'channels' && /^\d{15,25}$/.test(k));
  for (const k of legacyKeys) {
    if (!d.channels[k]) d.channels[k] = d[k];
    delete d[k];
  }
  if (legacyKeys.length) store.touch();
}

/** Muat data sekali (idempoten). */
function ready() {
  if (!loading) {
    loading = store
      .load()
      .then(() => migrateLegacy())
      .catch(() => {});
  }
  return loading;
}

// langsung mulai load biar cache keisi sebelum dipakai
ready();

function table() {
  if (!store.data.channels || typeof store.data.channels !== 'object') store.data.channels = {};
  return store.data.channels;
}

function getChannel(guildId) {
  return table()[String(guildId)] || null;
}

function getAllChannels() {
  return { ...table() };
}

async function setChannel(guildId, channelId, repo = '') {
  await ready();
  table()[String(guildId)] = { channelId: String(channelId), repo: String(repo || '') };
  store.touch();
  await store.flush();
}

async function removeChannel(guildId) {
  await ready();
  delete table()[String(guildId)];
  store.touch();
  await store.flush();
}

module.exports = { ready, setChannel, getChannel, removeChannel, getAllChannels };
