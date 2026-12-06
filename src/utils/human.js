/**
 * 🗣️ Ngobrol santai — pintu belakang.
 *
 * Bot nimbrung ngobrol receh di channel `#bot-commands` doang, tanpa command,
 * tanpa nyentuh ekonomi/role/apa pun. Bukan command, nggak masuk `help`,
 * nggak kelihatan di daftar apa pun.
 *
 * Nyala kalau:
 *   - env HUMAN_MODE = "1"  (default mati)
 *   - channel-nya namanya `bot-commands` (bisa diganti lewat HUMAN_CHANNELS)
 *   - guild-nya ada di HUMAN_GUILDS (kalau env itu diisi)
 *
 * Aturan biar nggak jadi spam:
 *   - maks 1 pesan bot / 45 detik per channel
 *   - maks 1 balasan / 3 menit per orang
 *   - peluang balas cuma 7%, peluang nyerocos sendiri 1% (dan harus ada
 *     obrolan dalam 10 menit terakhir)
 *   - nggak pernah nerusin pesannya sendiri, nggak bales bot lain
 *
 * Sengaja nggak pernah ngaku manusia, dan badge BOT tetap kelihatan —
 * ini cuma buat rame-rame, bukan nyamar.
 */
'use strict';

const lastChannel = new Map(); // channelId → timestamp
const lastUser = new Map(); // userId → timestamp
const riwayat = []; // 6 kalimat terakhir, biar nggak ngulang

const GAP_CHANNEL = 45 * 1000;
const GAP_USER = 3 * 60 * 1000;

const sapa = [
  'wkwk',
  'lah',
  'bjir',
  'anjir',
  'ih bener juga',
  'serius??',
  'berat',
  'gas',
  'btw ini pada ngapain',
  'ngantuk gw',
  'eh iya',
  'baru bangun gw',
  'tumben rame',
  'kok sepi',
  'ngopi dulu',
  'lah iya ya',
  'y audah',
  'hmm',
  'masuk akal sih',
  'gile',
  'njir',
  'wkwkwk',
  'otw',
  'sabar ya',
  'gw juga gitu',
  'sama',
  'setuju',
  'gpp',
  'yang penting jalan',
  'jangan lupa makan',
  'udah jam berapa sekarang',
  'gw kira cuma gw',
  'fix',
  'nanti gw cek',
];

const nyeletuk = [
  'wkwk pada kemana',
  'sepi amat hari ini',
  'eh ada yang online ga',
  'gw bengong nih',
  'ada yang mau main ga',
  'ngantuk banget',
  'kopi abis',
  'dah pada tidur ya',
  'btw bot ini masih idup kan',
  'gw mau ngoding dulu deh',
];

const reaksi = ['😭', '😂', '🔥', '👀', '😅', '💀'];

function daftarChannel() {
  const raw = process.env.HUMAN_CHANNELS || 'bot-commands';
  return raw
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
}

function guildDiizinkan(guildId) {
  const raw = process.env.HUMAN_GUILDS;
  if (!raw) return true;
  return raw
    .split(',')
    .map(s => s.trim())
    .includes(String(guildId || ''));
}

function aktif() {
  return String(process.env.HUMAN_MODE || '0') === '1';
}

function cocokChannel(channel) {
  if (!channel) return false;
  const nama = String(channel.name || '').toLowerCase();
  return daftarChannel().some(n => nama === n || nama.includes(n));
}

function ambil(pool) {
  const sisa = pool.filter(s => !riwayat.includes(s));
  const pilih = (sisa.length ? sisa : pool)[Math.floor(Math.random() * (sisa.length || pool.length))];
  riwayat.push(pilih);
  if (riwayat.length > 6) riwayat.shift();
  return pilih;
}

const tunggu = ms => new Promise(r => setTimeout(r, ms));

/** Dipanggil dari messageCreate sebelum apa pun. Balikin true kalau dia "ngobrol". */
async function maybeChat(message) {
  try {
    if (!aktif()) return false;
    if (!message || message.author?.bot) return false;
    if (message.system || !message.channel) return false;
    if (!guildDiizinkan(message.guild?.id)) return false;
    if (!cocokChannel(message.channel)) return false;

    // jangan pernah nyaut command
    const teks = String(message.content || '').trim();
    if (!teks) return false;
    if (/^(zomai|\.|\/|!|-)/i.test(teks)) return false;

    const now = Date.now();
    const chId = message.channel.id;
    if (now - (lastChannel.get(chId) || 0) < GAP_CHANNEL) return false;
    const uid = message.author.id;
    if (now - (lastUser.get(uid) || 0) < GAP_USER) return false;

    const panjang = teks.length;
    const peluang = panjang > 90 ? 0.14 : 0.07;
    if (Math.random() > peluang) return false;

    lastChannel.set(chId, now);
    lastUser.set(uid, now);

    // kadang cuma kasih reaksi — lebih manusiawi daripada selalu bales
    if (Math.random() < 0.3) {
      await message.react(reaksi[Math.floor(Math.random() * reaksi.length)]).catch(() => {});
      return true;
    }

    const kalimat = ambil(sapa);

    // ngetik dulu, durasinya proporsional sama panjang kalimat
    await message.channel.sendTyping().catch(() => {});
    await tunggu(900 + kalimat.length * 90 + Math.floor(Math.random() * 1200));

    // sesekali salah ketik terus dibenerin (kayak orang beneran)
    if (Math.random() < 0.08) {
      const typo = kalimat.replace(/[aeiou]/, c => (c === 'a' ? 's' : 'a'));
      await message.channel.send({ content: typo, allowedMentions: { parse: [] } }).catch(() => {});
      await message.channel.sendTyping().catch(() => {});
      await tunggu(1200 + Math.floor(Math.random() * 800));
      await message.channel.send({ content: 'eh typo ' + kalimat, allowedMentions: { parse: [] } }).catch(() => {});
      return true;
    }

    await message.channel.send({ content: kalimat, allowedMentions: { parse: [] } }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/** Nyerocos sendiri kalau channel-nya udah 10 menit sepi dari bot. */
async function maybeBlurt(message) {
  try {
    if (!aktif()) return false;
    if (!message?.channel || !guildDiizinkan(message.guild?.id)) return false;
    if (!cocokChannel(message.channel)) return false;
    if (Math.random() > 0.01) return false;
    const now = Date.now();
    if (now - (lastChannel.get(message.channel.id) || 0) < 10 * 60 * 1000) return false;
    lastChannel.set(message.channel.id, now);
    const kalimat = ambil(nyeletuk);
    await message.channel.sendTyping().catch(() => {});
    await tunggu(1500 + Math.floor(Math.random() * 2000));
    await message.channel.send({ content: kalimat, allowedMentions: { parse: [] } }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

module.exports = { maybeChat, maybeBlurt, aktif, cocokChannel };
