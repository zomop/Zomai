/**
 * ⚡ Bypass cooldown — khusus founder (akun pemilik bot).
 *
 * Semua cooldown (daily, work, hunt, fish, mine, chop, farm, beg, rob) jadi 0
 * buat ID yang ada di daftar ini.
 *
 * Default: ID founder di bawah. Bisa diubah lewat `zomai bypass on/off`
 * atau env BYPASS_IDS (dipisah koma).
 *
 * File: data/bypass.json → { enabled: true, ids: ["..."] }
 */
'use strict';

const { Store } = require('./store');

const FOUNDER_ID = process.env.FOUNDER_ID || '1378952029640065045';

const store = new Store('data/bypass.json', { enabled: true, ids: [FOUNDER_ID] });

function envIds() {
  return (process.env.BYPASS_IDS || '')
    .split(/[,\s]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

function ids() {
  const list = Array.isArray(store.data.ids) && store.data.ids.length ? store.data.ids : [FOUNDER_ID];
  return new Set([...list, ...envIds()].map(String));
}

const enabled = () => store.data.enabled !== false;

/** Apakah user ini bebas cooldown? */
function active(userId) {
  if (!userId) return false;
  if (!enabled()) return false;
  return ids().has(String(userId));
}

function setEnabled(value) {
  store.data.enabled = Boolean(value);
  store.touch();
  store.flush().catch(() => {});
  return enabled();
}

function toggle() {
  return setEnabled(!enabled());
}

function add(userId) {
  const id = String(userId);
  store.data.ids = [...new Set([...(store.data.ids || []), id])];
  store.touch();
  store.flush().catch(() => {});
  return true;
}

function remove(userId) {
  const id = String(userId);
  store.data.ids = (store.data.ids || []).filter(x => String(x) !== id);
  store.touch();
  store.flush().catch(() => {});
  return true;
}

function status() {
  return { enabled: enabled(), founder: FOUNDER_ID, ids: [...ids()] };
}

async function init() {
  try {
    await store.load();
  } catch {
    /* offline: pakai default */
  }
  return store.data;
}

module.exports = { init, active, enabled, setEnabled, toggle, add, remove, ids, status, store, FOUNDER_ID };
