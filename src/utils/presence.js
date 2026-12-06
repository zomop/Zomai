/**
 * 🖥️ Presence "lagi ngoding" — status bot yang ganti-ganti file tiap beberapa detik.
 *
 * BATASNYA (penting):
 *   Bot cuma bisa set **teks aktivitas** (Playing/Watching/Competing + nama).
 *   Gambar asset (ikon VS Code kecil), kolom "details/state", dan timer
 *   "elapsed" itu fitur **Rich Presence RPC** — cuma bisa dipakai aplikasi
 *   yang jalan di komputer dengan Discord desktop (butuh IPC lokal).
 *   Bot di server nggak punya jalur itu, jadi yang dikerjakan di sini:
 *   teks aktivitas yang berputar, seolah lagi buka-buka file project zomop.
 *
 * Nyalain: PRESENCE_MODE=code (default mati)
 * Atur jeda: PRESENCE_INTERVAL=40000 (milidetik)
 * Folder project di status: PRESENCE_PROJECT=zomop
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

function aktif() {
  return String(process.env.PRESENCE_MODE || '') === 'code';
}

/** Ambil daftar file asli repo (biar nama file di status nyambung sama kenyataan). */
function daftarFile() {
  const hasil = [];
  const jelajah = (dir, prefix) => {
    let isi;
    try {
      isi = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of isi) {
      if (ent.name.startsWith('.') || ent.name === 'node_modules' || ent.name === '__pycache__') continue;
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) jelajah(path.join(dir, ent.name), rel);
      else if (/\.(js|py|json|md)$/.test(ent.name)) hasil.push(rel);
    }
  };
  jelajah(path.join(ROOT, 'src'), 'src');
  jelajah(path.join(ROOT, 'tools'), 'tools');
  hasil.push('README.md', 'package.json', '.env.example');
  return hasil;
}

const proj = () => process.env.PRESENCE_PROJECT || 'zomop';

const POLA = [
  f => `${proj()}/${f}`,
  f => `${proj()}/${f} — unsaved`,
  f => `Editing ${path.basename(f)} · ${proj()}`,
  f => `${proj()}/${f}`,
  f => `Visual Studio Code · ${proj()}/${path.dirname(f)}`,
  f => `${path.basename(f)} — ${proj()} (modified)`,
];

let timer = null;
let file = [];

function putar(client) {
  const { ActivityType } = require('discord.js');
  if (!file.length) file = daftarFile();
  if (!file.length) return;

  const pilih = file[Math.floor(Math.random() * file.length)];
  const nama = POLA[Math.floor(Math.random() * POLA.length)](pilih);
  // dominan "Playing", sesekali "Watching"/"Competing" biar nggak monoton
  const undi = Math.random();
  const tipe = undi < 0.72 ? ActivityType.Playing : undi < 0.9 ? ActivityType.Watching : ActivityType.Competing;

  try {
    client.user.setActivity(nama, { type: tipe });
  } catch {}
}

/** Mulai puteran status. Aman dipanggil berkali-kali. */
function start(client) {
  if (!aktif() || !client?.user) return false;
  if (timer) return true;
  const jeda = Number(process.env.PRESENCE_INTERVAL || 40000);
  putar(client);
  timer = setInterval(() => putar(client), Math.max(15000, jeda));
  if (timer.unref) timer.unref();
  return true;
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { aktif, start, stop, daftarFile, putar };
