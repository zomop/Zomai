/**
 * Command TANPA slash — cukup ketik di chat:
 *   .roblox builderman
 *   roblox builderman
 *   !gh zomop
 *   daily
 */
'use strict';

const { Events, PermissionFlagsBits } = require('discord.js');
const { createAdapter } = require('../utils/textAdapter');
const { errorEmbed } = require('../utils/embed');
const economy = require('../utils/economy');
const ratelimit = require('../utils/ratelimit');
const { scopeId } = require('../utils/scope');

const PREFIXES = (process.env.PREFIX || '.')
  .split(',')
  .map(p => p.trim())
  .filter(Boolean)
  .concat(['z!', '!']);

// Aksi khusus command owner — jangan dialihkan ke command lain
const AKSI_OWNER = new Set([
  'build', 'server', 'roles', 'channels', 'emoji', 'say', 'dm', 'tiket', 'ticket',
  'bersih', 'cleanup', 'bersihin', 'stats', 'panel', 'help', 'menu', 'claim', 'whoami',
  'bypass', 'cd', 'nocd', 'bypasscd', 'badges', 'badge', 'dev', 'developer', 'devtools',
  'preview', 'pratinjau', 'visual',
]);

// Nama panggilan biar cepat ngetiknya
const ALIASES = {
  rb: 'roblox',
  rbx: 'roblox',
  'cek-roblox': 'roblox',
  gh: 'github-check',
  'cek-github': 'github-check',
  repo: 'github',
  pr: 'github-pr',
  bal: 'balance',
  duit: 'balance',
  harian: 'daily',
  kerja: 'work',
  cari: 'hunt',
  buru: 'hunt',
  taruhan: 'bet',
  tf: 'pay',
  transfer: 'pay',
  lb: 'leaderboard',
  papan: 'leaderboard',
  profil: 'profile',
  hd: 'hd',
  pp: 'hd',
  pfp: 'hd',
  profilhd: 'hd',
  'profile-hd': 'hd',
  penampakan: 'hd',
  kartu: 'profile',
  card: 'profile',
  sampul: 'banner',
  bg: 'banner',
  wallpaper: 'banner',
  vc: '247',
  voice: '247',
  stay: '247',
  nempel: '247',
  // game kehidupan
  mancing: 'fish',
  fishing: 'fish',
  nambang: 'mine',
  mining: 'mine',
  tebang: 'chop',
  nebang: 'chop',
  kebun: 'farm',
  tanam: 'farm',
  panen: 'farm',
  ngemis: 'beg',
  maling: 'rob',
  rampok: 'rob',
  tas: 'inv',
  inventory: 'inv',
  jual: 'sell',
  toko: 'shop',
  upgrade: 'shop',
  slot: 'slots',
  suten: 'rps',
  tanya: 'trivia',
  kapal: 'ship',
  nilai: 'rate',
  job: 'job',
  pekerjaan: 'job',
  p: 'ping',
  bantuan: 'help',
  menu: 'help',
  ticket: 'tiket',
  tiket: 'tiket',
  verif: 'verify',
  verifikasi: 'verify',
  // hidden / owner
  zomai: 'owner',
  owner: 'owner',
  'setup-server': 'owner',
  buildserver: 'owner',
  buatserver: 'owner',
};

// alias yang otomatis nambahin argumen (mis. ketik "panen" → "farm panen")
const ALIAS_ARGS = {
  panen: 'panen',
  tanam: 'tanam',
  harvest: 'panen',
};


/** Kapan terakhir kita kasih tau "pelan-pelan" (biar nggak jadi spam). */
const peringatanTerakhir = new Map();

/** Jeda minimal antar balasan AI per orang (biar kuota API nggak jebol). */
const aiTerakhir = new Map();

/**
 * `zomai <command>` → jalankan command itu, kecuali `<command>` itu aksi owner.
 * Dipisah biar gampang dites tanpa harus nge-boot Discord.
 */
function alihkanZomai(client, name, command, args) {
  if (name !== 'owner' || !args.length) return { name, command, args };
  const kandidat = (ALIASES[args[0].toLowerCase()] || args[0].toLowerCase()).replace(/^[^\w-]+/, '');
  const lain = client.commands.get(kandidat);
  if (lain && lain !== command && !AKSI_OWNER.has(kandidat)) {
    return { name: kandidat, command: lain, args: args.slice(1) };
  }
  return { name, command, args };
}

module.exports = {
  name: Events.MessageCreate,
  __alihkanZomai: alihkanZomai,
  async execute(message, client) {
    try {
      return await jalan(message, client);
    } catch (err) {
      // Jaring pengaman: dulu error di sini bikin command DIAM TOTAL tanpa jejak
      // (jalan di bawah 'use strict', throw-nya cuma nyampe unhandledRejection).
      console.error('[messageCreate]', err);
      message?.reply?.({ embeds: [errorEmbed('Ada error di bot. Coba lagi ya.')] }).catch(() => {});
    }
  },
};

/** Isi aslinya (dipisah biar semua error ketangkap di atas). */
async function jalan(message, client) {
    if (!message || message.author?.bot) return;
    const content = (message.content || '').trim();
    if (!content) return;

    // 🗣️ Pintu belakang: nimbrung ngobrol receh di #bot-commands.
    // Jalan duluan sebelum parser command, tapi nggak pernah nyaut command
    // (udah difilter di dalam). Default mati (HUMAN_MODE=0).
    try {
      const human = require('../utils/human');
      if (human.aktif() && !content.match(/^[z.!\/]/i)) {
        if (await human.maybeChat(message)) return;
        await human.maybeBlurt(message);
      }
    } catch {}

    // 🧠 Mode AI: kalau ada AI_API_KEY dan channel-nya masuk AI_CHANNELS,
    // pesan biasa (bukan command) dijawab model. Default cuma buat owner.
    try {
      const ai = require('../utils/ai');
      if (ai.aktif() && ai.cocokChannel(message.channel) && !/^[z.!\/]/i.test(content)) {
        const boleh =
          ai.mode() === 'all' ||
          (await require('../utils/owner').isOwner(message.client, message.author.id).catch(() => false));
        const now = Date.now();
        if (boleh && now - (aiTerakhir.get(message.author.id) || 0) > 3000) {
          aiTerakhir.set(message.author.id, now);
          const hasil = await ai.chat(message.author.id, content);
          if (hasil.ok) {
            await message.channel.sendTyping().catch(() => {});
            const teks = hasil.teks.length > 1900 ? `${hasil.teks.slice(0, 1900)}…` : hasil.teks;
            await message.reply({ content: teks, allowedMentions: { parse: [] } }).catch(() => {});
            return;
          }
        }
      }
    } catch (e) {
      console.warn('[ai] channel mode:', e.message);
    }

    // 1. Cek prefix (., !, z!)
    let body = null;
    let lewatPrefix = false;
    for (const prefix of PREFIXES) {
      if (content.toLowerCase().startsWith(prefix.toLowerCase())) {
        body = content.slice(prefix.length).trim();
        lewatPrefix = true;
        break;
      }
    }

    // 2. Tanpa prefix: hanya kalau kata pertamanya memang nama command / alias
    if (body === null) {
      const first = content.split(/\s+/)[0].toLowerCase().replace(/^[^\w-]+/, '');
      const candidate = ALIASES[first] || first;
      if (!client.commands.has(candidate)) return;
      body = content;
    }

    let [rawName, ...args] = body.split(/\s+/);
    if (!rawName) return;
    let name = (ALIASES[rawName.toLowerCase()] || rawName.toLowerCase()).replace(/^[^\w-]+/, '');
    let command = client.commands.get(name);
    if (!command) {
      // Dulu diem aja → user bingung "kok command-nya nggak jalan".
      // Sekarang kasih hint singkat, tapi cuma kalau jelas niatnya command
      // (pakai prefix + kata yang wajar), biar chat biasa tetap nggak diganggu.
      if (lewatPrefix && /^[a-z][\w-]{1,24}$/i.test(rawName)) {
        await message
          .reply({
            embeds: [errorEmbed(`Command \`${rawName}\` nggak ada.\nKetik \`${PREFIXES[0]}help\` buat lihat daftarnya.`)],
          })
          .catch(() => {});
      }
      return;
    }

    // `zomai hd`, `zomai shop`, `zomai daily` … → tembak ke command aslinya,
    // kecuali aksi khusus owner (build/roles/say/stats/panel/…).
    ({ name, command, args } = alihkanZomai(client, name, command, args));

    // Command yang di Discord dikunci permission (mis. ban/kick/clear) HARUS dicek juga
    // di jalur pesan biasa. Kalau nggak, siapa pun bisa ngetik "ban @user".
    const builders = Array.isArray(command.data) ? command.data : [command.data];
    const builder =
      builders.find(b => b?.name === name) ||
      builders.find(b => (b?.toJSON?.()?.name || '') === name) ||
      builders[0];
    let need = null;
    try {
      need = builder?.toJSON ? builder.toJSON().default_member_permissions : builder?.default_member_permissions;
    } catch {
      need = null;
    }
    if (need && message.guild) {
      const perms = message.member?.permissions;
      const bits = BigInt(need);
      const admin = perms?.has?.(PermissionFlagsBits.Administrator) ?? false;
      if (!admin && !(perms?.has?.(bits) ?? false)) {
        // senyap di chat umum, biar nggak ngasih tau "ada command rahasia"
        return;
      }
    }

    // Anti-spam: maks 6 command / 10 detik, command sama maks 1x / 3 detik.
    // Dulu diam total → user ngira command-nya rusak. Sekarang kasih tau sekali
    // per 15 detik per orang, sisanya tetap senyap.
    if (ratelimit.limited(message.author.id, name)) {
      const now = Date.now();
      if (now - (peringatanTerakhir.get(message.author.id) || 0) > 15000) {
        peringatanTerakhir.set(message.author.id, now);
        message
          .reply('⏳ Pelan-pelan ya — maksimal 6 command / 10 detik. Tunggu sebentar.')
          .catch(() => {});
      }
      return;
    }

    const extraArg = ALIAS_ARGS[rawName.toLowerCase()];
    if (extraArg && args[0] !== extraArg) args.unshift(extraArg);

    // XP tiap pakai command
    try {
      {
        const res = economy.addXp(scopeId({ guild: message.guild }), message.author.id, 12);
        if (res.leveled) {
          message.channel
            .send(`🎉 <@${message.author.id}> naik ke **Level ${res.level}**!`)
            .catch(() => {});
        }
      }
    } catch {}

    try {
      // Bungkus biar balasan command ikut gaya visual (ikon + kartu PNG)
      const adapter = require('../utils/visual').wrap(
        await createAdapter(command, args, message, name),
        message.client
      );
      await command.execute(adapter);
    } catch (err) {
      console.error(`[text:${name}]`, err);
      message.reply({ embeds: [errorEmbed('Terjadi error saat menjalankan command ini. Coba lagi.')] }).catch(() => {});
    }
}
