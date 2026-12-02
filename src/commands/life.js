/**
 * 🌱 Game kehidupan — biar server nggak sepi.
 *
 *   fish             🎣 mancing (cooldown 30 detik)
 *   mine             ⛏️ nambang (45 detik)
 *   chop             🪓 nebang pohon (40 detik)
 *   farm tanam padi  🌱 kebun: tanam, tunggu, panen
 *   beg              🥺 ngemis (2,5 menit)
 *   rob @user        😈 maling koin (10 menit)
 *   inv              🎒 isi tas + nilai jual
 *   sell all         💰 jual isi tas
 *   shop             🛒 upgrade alat biar hasil makin gede
 */
'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco = require('../utils/economy');
const life = require('../utils/life');
const { errorEmbed } = require('../utils/embed');
const { makePrivate } = require('../utils/private');
const { scopeId } = require('../utils/scope');
const bypass = require('../utils/bypass');
const ownerUtil = require('../utils/owner');

const C = 0x57f287;
const GOLD = 0xf1c40f;
const RED = 0xed4245;

/** Founder/developer bot? (buat item & badge khusus DEV) */
const isDevUser = (i) => ownerUtil.isOwner(i.client, i.user?.id).catch(() => false);

const bypassNote = uid => (bypass.active(uid) ? '\n⚡ **Bypass cooldown aktif** — nggak nunggu apa-apa, gas terus.' : '');

// ------------------------------------------------------------------ mancing --

async function fish(i) {
  const uid = scopeId(i);
  const u = eco.getUser(uid, i.user.id);
  const left = eco.cooldownLeft(u.fish, eco.CD.fish, i.user.id);
  if (left > 0) return i.reply({ embeds: [errorEmbed(`Pancingan masih di air 😅 Tunggu **${eco.fmtDuration(left)}**.`)] });

  const lvl = life.toolLevel(u, 'rod');
  const dev = await isDevUser(i);
  const devDrop = dev && Math.random() < life.DEV_DROP;
  const item = devDrop ? life.rollDev('fish') : life.roll(life.FISH, lvl);
  const coinBonus = devDrop
    ? 250 + Math.floor(Math.random() * 250)
    : Math.floor((20 + Math.random() * 30) * life.valueMultiplier(lvl));
  u.fish = Date.now();
  u.stats.fished = (u.stats.fished || 0) + 1;
  life.addItem(u, item);
  eco.addCoins(uid, i.user.id, coinBonus);
  eco.store.touch();

  const rare = item.value >= 300;
  return i.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(devDrop ? 0xf1c40f : rare ? GOLD : C)
        .setTitle(devDrop ? '🔒 ITEM DEV! Naga dari dasar laut' : rare ? '🎣 WOW! Dapet yang langka!' : '🎣 Mancing')
        .setDescription(
          `Kamu menarik **${item.name}** (${eco.coins(item.value)} kalau dijual)\n` +
            `💵 Bonus langsung: **${eco.coins(coinBonus)}**\n\n` +
            `Tas: \`inv\` • Jual: \`sell ${item.id}\`${bypassNote(i.user.id)}`,
        )
        .setFooter({ text: `Pancingan Lv.${lvl} • Cooldown 30 detik` })
        .setTimestamp(),
    ],
  });
}

// ----------------------------------------------------------------- nambang --

async function mine(i) {
  const uid = scopeId(i);
  const u = eco.getUser(uid, i.user.id);
  const left = eco.cooldownLeft(u.mine, eco.CD.mine, i.user.id);
  if (left > 0) return i.reply({ embeds: [errorEmbed(`Belum kuat ngangkat beliung 🥵 Tunggu **${eco.fmtDuration(left)}**.`)] });

  const lvl = life.toolLevel(u, 'pick');
  const dev = await isDevUser(i);
  const devDrop = dev && Math.random() < life.DEV_DROP;
  const item = devDrop ? life.rollDev('mine') : life.roll(life.ORE, lvl);
  const coinBonus = devDrop
    ? 300 + Math.floor(Math.random() * 300)
    : Math.floor((25 + Math.random() * 40) * life.valueMultiplier(lvl));
  u.mine = Date.now();
  u.stats.mined = (u.stats.mined || 0) + 1;
  life.addItem(u, item);
  eco.addCoins(uid, i.user.id, coinBonus);
  eco.store.touch();

  const rare = item.value >= 600;
  return i.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(devDrop ? 0xf1c40f : rare ? GOLD : C)
        .setTitle(devDrop ? '🔒 BIJIH DEV! Cuma developer yang bisa nemu' : rare ? '⛏️ JACKPOT! Bijih langka!' : '⛏️ Nambang')
        .setDescription(
          `Kamu menemukan **${item.name}** (${eco.coins(item.value)} kalau dijual)\n` +
            `💵 Bonus langsung: **${eco.coins(coinBonus)}**\n\n` +
            `Tas: \`inv\` • Jual: \`sell ${item.id}\`` + bypassNote(i.user.id),
        )
        .setFooter({ text: `Beliung Lv.${lvl} • Cooldown 45 detik` })
        .setTimestamp(),
    ],
  });
}

// ------------------------------------------------------------------ nebang --

async function chop(i) {
  const uid = scopeId(i);
  const u = eco.getUser(uid, i.user.id);
  const left = eco.cooldownLeft(u.chop, eco.CD.chop, i.user.id);
  if (left > 0) return i.reply({ embeds: [errorEmbed(`Kapaknya masih nempel di pohon 🪓 Tunggu **${eco.fmtDuration(left)}**.`)] });

  const lvl = life.toolLevel(u, 'axe');
  const dev = await isDevUser(i);
  const devDrop = dev && Math.random() < life.DEV_DROP;
  const item = devDrop ? life.rollDev('chop') : life.roll(life.WOOD, lvl);
  const coinBonus = devDrop
    ? 280 + Math.floor(Math.random() * 280)
    : Math.floor((18 + Math.random() * 35) * life.valueMultiplier(lvl));
  u.chop = Date.now();
  u.stats.chopped = (u.stats.chopped || 0) + 1;
  life.addItem(u, item);
  eco.addCoins(uid, i.user.id, coinBonus);
  eco.store.touch();

  const rare = item.value >= 400;
  return i.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(devDrop ? 0xf1c40f : rare ? GOLD : C)
        .setTitle(devDrop ? '🔒 KAYU DEV! Pohon dari dimensi lain' : rare ? '🪓 Kayu legendaris!' : '🪓 Nebang Pohon')
        .setDescription(
          `Kamu dapat **${item.name}** (${eco.coins(item.value)} kalau dijual)\n` +
            `💵 Bonus langsung: **${eco.coins(coinBonus)}**\n\n` +
            `Tas: \`inv\` • Jual: \`sell ${item.id}\`` + bypassNote(i.user.id),
        )
        .setFooter({ text: `Kapak Lv.${lvl} • Cooldown 40 detik` })
        .setTimestamp(),
    ],
  });
}

// ------------------------------------------------------------------- kebun --

async function farm(i) {
  const uid = scopeId(i);
  const u = eco.getUser(uid, i.user.id);
  const priv = makePrivate(i);
  const aksi = (i.options.getString('aksi') || 'status').toLowerCase().trim();
  const jenis = (i.options.getString('jenis') || 'padi').toLowerCase().trim();

  // status
  if (['status', 'cek', 'lihat'].includes(aksi)) {
    const st = life.farmReady(u);
    if (!st.planted) {
      const dev = await isDevUser(i);
      const daftar = Object.entries(life.CROPS)
        .filter(([, c]) => !c.devOnly || dev)
        .map(([k, c]) => `• \`farm tanam ${k}\` — ${c.name}${c.devOnly ? ' 🔒DEV' : ''} | benih ${eco.coins(c.seed)} → panen ${eco.coins(c.reward)} (${c.minutes} menit)`)
        .join('\n');
      return priv.reply({
        embeds: [
          new EmbedBuilder().setColor(C).setTitle('🌱 Kebun kosong').setDescription(`Tanam dulu:\n${daftar}`),
        ],
      });
    }
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(st.ready ? GOLD : C)
          .setTitle(`🌱 Kebun: ${st.crop.name}`)
          .setDescription(
            st.ready
              ? `Udah siap panen! Ketik \`farm panen\` → dapat **${eco.coins(st.crop.reward)}**`
              : `Belum siap, tunggu **${life.fmtLeft(st.leftMs)}** lagi.\nKetik \`farm panen\` nanti.`,
          ),
      ],
    }).then(() => priv.autoCleanup(30 * 1000));
  }

  // tanam
  if (['tanam', 'plant', 'semai'].includes(aksi)) {
    const crop = life.cropById(jenis);
    if (crop && crop.devOnly && !(await isDevUser(i))) {
      return priv.reply({ embeds: [errorEmbed(`Bibit **${jenis}** nggak ada. Ketik \`kebun\` buat lihat daftar.`)] });
    }
    if (!crop) {
      return priv.reply({ embeds: [errorEmbed(`Bibit **${jenis}** nggak ada. Pilihan: ${Object.keys(life.CROPS).map(k => `\`${k}\``).join(', ')}`)] });
    }
    if (u.farm) return priv.reply({ embeds: [errorEmbed('Kebun kamu masih ada isinya. Panen dulu: `farm panen`.')] });
    if (u.coins < crop.seed) return priv.reply({ embeds: [errorEmbed(`Koin kurang buat beli bibit. Butuh ${eco.coins(crop.seed)}, punya kamu ${eco.coins(u.coins)}.`)] });

    eco.addCoins(uid, i.user.id, -crop.seed);
    u.farm = { crop: jenis, plantedAt: Date.now() };
    eco.store.touch();
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(C)
          .setTitle(`🌱 ${crop.name} ditanam`)
          .setDescription(`Bibit: **${eco.coins(crop.seed)}** (kepotong)\nPanen dalam **${crop.minutes} menit** → **${eco.coins(crop.reward)}**\n\nKetik \`farm panen\` nanti.`),
      ],
    }).then(() => priv.autoCleanup(45 * 1000));
  }

  // panen
  if (['panen', 'harvest', 'ambil'].includes(aksi)) {
    const st = life.farmReady(u);
    if (!st.planted) return priv.reply({ embeds: [errorEmbed('Kebun kamu kosong. Tanam dulu: `farm tanam padi`.')] });
    if (!st.ready) return priv.reply({ embeds: [errorEmbed(`Belum siap panen. Tunggu **${life.fmtLeft(st.leftMs)}** lagi.`)] });

    // bonus kecil dari level (biar kebun juga kerasa progresnya)
    const bonus = Math.floor(st.crop.reward * (0.15 * (u.level - 1)));
    const total = st.crop.reward + bonus;
    eco.addCoins(uid, i.user.id, total);
    u.farm = null;
    u.stats.farmed = (u.stats.farmed || 0) + 1;
    eco.store.touch();
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(GOLD)
          .setTitle(`🧺 Panen ${st.crop.name} berhasil!`)
          .setDescription(`Hasil: **${eco.coins(total)}**${bonus ? ` (termasuk bonus level ${eco.coins(bonus)})` : ''}\n\nTanam lagi: \`farm tanam jagung\``),
      ],
    }).then(() => priv.autoCleanup(45 * 1000));
  }

  return priv.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(C)
        .setTitle('🌱 Kebun')
        .setDescription('`farm` — lihat kebun\n`farm tanam <jenis>` — tanam\n`farm panen` — panen kalau udah siap'),
    ],
  }).then(() => priv.autoCleanup(30 * 1000));
}

// ------------------------------------------------------------------- ngemis --

const BEG_LINES = [
  'Kamu ngemis di lampu merah, ada bapak baik hati ngasih',
  'Kamu nari di pinggir jalan, penonton ngasih',
  'Kamu jualan tisu, laku',
  'Kamu nyanyi di angkot, penumpang kasihan ngasih',
  'Kamu bantu bawa belanjaan ibu-ibu, dapat',
  'Kamu nungguin parkir motor, dapat',
];

async function beg(i) {
  const uid = scopeId(i);
  const u = eco.getUser(uid, i.user.id);
  const left = eco.cooldownLeft(u.beg, eco.CD.beg, i.user.id);
  if (left > 0) return i.reply({ embeds: [errorEmbed(`Malu ah, ngemis terus 🥺 Tunggu **${eco.fmtDuration(left)}**.`)] });

  u.beg = Date.now();
  const line = BEG_LINES[Math.floor(Math.random() * BEG_LINES.length)];

  // 12% kesempatan digampar (bonus 0)
  if (Math.random() < 0.12) {
    eco.store.touch();
    return i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(RED)
          .setTitle('🥺 Gagal ngemis')
          .setDescription(`${line.replace('ngasih', 'malah ngusir')} **0** 🪙\n\nKasian... coba lagi nanti.`),
      ],
    });
  }

  const reward = 20 + Math.floor(Math.random() * 90);
  eco.addCoins(uid, i.user.id, reward);
  u.stats.begged = (u.stats.begged || 0) + 1;
  eco.store.touch();
  return i.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(C)
        .setTitle('🥺 Ngemis')
        .setDescription(`${line} **${eco.coins(reward)}**\n\nSaldo: **${eco.coins(eco.getUser(uid, i.user.id).coins)}**${bypassNote(i.user.id)}`),
    ],
  });
}

// ------------------------------------------------------------------ maling --

async function rob(i) {
  const uid = scopeId(i);
  const target = i.options.getUser('user');
  const priv = makePrivate(i);
  const u = eco.getUser(uid, i.user.id);
  const left = eco.cooldownLeft(u.rob, eco.CD.rob, i.user.id);
  if (left > 0) return priv.reply({ embeds: [errorEmbed(`Polisi masih nyari kamu 🚨 Tunggu **${eco.fmtDuration(left)}**.`)] });
  if (!target) return priv.reply({ embeds: [errorEmbed('Tag korbannya: `rob @teman`')] });
  if (target.id === i.user.id) return priv.reply({ embeds: [errorEmbed('Nggak bisa maling ke diri sendiri 😅')] });
  if (target.bot) return priv.reply({ embeds: [errorEmbed('Bot nggak bawa duit.')] });

  const victim = eco.getUser(uid, target.id);
  if (victim.coins < 100) return priv.reply({ embeds: [errorEmbed(`<@${target.id}> miskin, nggak ada yang bisa dimaling (minimal 100 🪙).`)] });

  u.rob = Date.now();
  const success = Math.random() < 0.45;
  const amount = Math.min(600, Math.max(20, Math.floor(victim.coins * (0.1 + Math.random() * 0.15))));

  if (success) {
    eco.addCoins(uid, target.id, -amount);
    eco.addCoins(uid, i.user.id, amount);
    u.stats.robbed = (u.stats.robbed || 0) + amount;
    eco.store.touch();
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(GOLD)
          .setTitle('😈 Berhasil maling!')
          .setDescription(`Kamu ngambil **${eco.coins(amount)}** dari <@${target.id}> tanpa ketahuan 🏃\n\nSaldo kamu: **${eco.coins(eco.getUser(uid, i.user.id).coins)}**${bypassNote(i.user.id)}`),
      ],
    }).then(() => priv.autoCleanup(60 * 1000));
  }

  const penalty = Math.min(500, Math.max(20, Math.floor(u.coins * 0.1)));
  eco.addCoins(uid, i.user.id, -penalty);
  eco.addCoins(uid, target.id, penalty);
  eco.store.touch();
  return priv.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(RED)
        .setTitle('🚨 Ketahuan!')
        .setDescription(
          `<@${target.id}> sadar dompetnya dipegang orang. Kamu kena denda **${eco.coins(penalty)}** yang langsung dikasih ke dia.` +
            bypassNote(i.user.id),
        ),
    ],
  }).then(() => priv.autoCleanup(60 * 1000));
}

// --------------------------------------------------------------------- tas --

async function inv(i) {
  const uid = scopeId(i);
  const priv = makePrivate(i);
  const u = eco.getUser(uid, i.user.id);
  const rows = life.bagList(u);

  if (!rows.length) {
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(C)
          .setTitle('🎒 Tas kosong')
          .setDescription('Belum ada barang. Coba `fish`, `mine`, `chop`, atau `hunt` dulu.'),
      ],
    }).then(() => priv.autoCleanup(30 * 1000));
  }

  const desc = rows
    .map(r => `${r.item.devOnly ? '🔒 ' : ''}${r.item.name} × **${r.qty}** — ${eco.coins(r.item.value * r.qty)} (\`sell ${r.id}\`)`)
    .join('\n');
  const devItems = life.devCount(u);

  return priv.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(GOLD)
        .setTitle('🎒 Tas kamu')
        .setDescription(
          `${desc}\n\n**Total nilai: ${eco.coins(life.bagValue(u))}**${devItems ? `\n🔒 Item DEV: **${devItems}** (khusus founder)` : ''}\n\nJual semua: \`sell all\``,
        )
        .setFooter({ text: `Kapasitas: ${rows.reduce((a, r) => a + r.qty, 0)} barang` }),
    ],
  }).then(() => priv.autoCleanup(60 * 1000));
}

async function sell(i) {
  const uid = scopeId(i);
  const priv = makePrivate(i);
  const u = eco.getUser(uid, i.user.id);
  const what = (i.options.getString('barang') || 'all').toLowerCase().trim();
  const rows = life.bagList(u);

  if (!rows.length) return priv.reply({ embeds: [errorEmbed('Tas kamu kosong, nggak ada yang bisa dijual.')] });

  if (['all', 'semua', 'semuanya'].includes(what)) {
    const total = life.bagValue(u);
    const count = rows.reduce((a, r) => a + r.qty, 0);
    u.items = {};
    eco.addCoins(uid, i.user.id, total);
    eco.store.touch();
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(GOLD)
          .setTitle('💰 Semua barang terjual')
          .setDescription(`${count} barang laku **${eco.coins(total)}**\n\nSaldo: **${eco.coins(eco.getUser(uid, i.user.id).coins)}**`),
      ],
    }).then(() => priv.autoCleanup(45 * 1000));
  }

  const item = life.itemById(what);
  const qty = item ? u.items[item.id] || 0 : 0;
  if (!item || qty <= 0) {
    return priv.reply({ embeds: [errorEmbed(`Kamu nggak punya **${what}**. Cek tas: \`inv\``)] });
  }

  delete u.items[item.id];
  const total = item.value * qty;
  eco.addCoins(uid, i.user.id, total);
  eco.store.touch();
  return priv.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(GOLD)
        .setTitle('💰 Terjual')
        .setDescription(`${item.name} × **${qty}** laku **${eco.coins(total)}**\n\nSaldo: **${eco.coins(eco.getUser(uid, i.user.id).coins)}**`),
    ],
  }).then(() => priv.autoCleanup(45 * 1000));
}

// -------------------------------------------------------------------- shop --

async function shop(i) {
  const uid = scopeId(i);
  const priv = makePrivate(i);
  const u = eco.getUser(uid, i.user.id);
  const what = (i.options.getString('barang') || '').toLowerCase().trim();

  const daftar = Object.entries(life.TOOLS)
    .map(([key, t]) => {
      const lvl = life.toolLevel(u, key);
      const price = life.upgradePrice(lvl);
      const status =
        lvl >= life.MAX_TOOL
          ? '**MAX** ✅'
          : `Lv.${lvl} → Lv.${lvl + 1} | ${eco.coins(price)} — \`shop beli ${key}\``;
      return `**${t.label}** — ${status}`;
    })
    .join('\n');

  if (!what || ['lihat', 'list', 'daftar'].includes(what)) {
    const dev = await isDevUser(i);
    const seksiDev = dev
      ? '\n\n**🔒 Khusus Developer**\n' +
        life.DEV_ALL.map(it => `• ${it.name} — ${eco.coins(it.value)} (drop 12% tiap mancing/nambang/tebang)`).join('\n') +
        `\n• 🌻 Bunga Developer — benih ${eco.coins(2500)} → panen ${eco.coins(18000)} (\`farm tanam bunga_dev\`)`
      : '';
    return priv.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(dev ? 0xf1c40f : C)
          .setTitle(dev ? '🛒 Toko Alat — 👑 mode developer' : '🛒 Toko Alat')
          .setDescription(`${daftar}\n\nTiap level: **+20% hasil** dan **+12% peluang barang langka**.\nSaldo kamu: **${eco.coins(u.coins)}**${seksiDev}`),
      ],
    }).then(() => priv.autoCleanup(60 * 1000));
  }

  const key = what.replace(/^(beli|buy)\s+/, '');
  const tool = life.toolById(key);
  if (!tool) {
    return priv.reply({ embeds: [errorEmbed(`Alat **${key}** nggak ada. Pilihan: \`rod\`, \`pick\`, \`axe\`.`)] });
  }

  const lvl = life.toolLevel(u, key);
  if (lvl >= life.MAX_TOOL) return priv.reply({ embeds: [errorEmbed(`**${tool.label}** kamu udah level maksimal (${life.MAX_TOOL}).`)] });

  const price = life.upgradePrice(lvl);
  if (u.coins < price) return priv.reply({ embeds: [errorEmbed(`Koin kurang. Butuh ${eco.coins(price)}, punya kamu ${eco.coins(u.coins)}.`)] });

  eco.addCoins(uid, i.user.id, -price);
  u.tools[key] = lvl + 1;
  eco.store.touch();
  return priv.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(GOLD)
        .setTitle(`🛠️ ${life.TOOLS[key].label} naik ke Lv.${lvl + 1}!`)
        .setDescription(
          `Harga: **${eco.coins(price)}**\nHasil sekarang **+${Math.round((life.valueMultiplier(lvl + 1) - 1) * 100)}%** dari sebelumnya.\n\nSaldo: **${eco.coins(eco.getUser(uid, i.user.id).coins)}**`,
        ),
    ],
  }).then(() => priv.autoCleanup(45 * 1000));
}

// ---------------------------------------------------------------- perintah --

module.exports = {
  data: [
    new SlashCommandBuilder().setName('fish').setDescription('🎣 Mancing dapet ikan (cooldown 30 detik)'),
    new SlashCommandBuilder().setName('mine').setDescription('⛏️ Nambang bijih (cooldown 45 detik)'),
    new SlashCommandBuilder().setName('chop').setDescription('🪓 Nebang pohon (cooldown 40 detik)'),
    new SlashCommandBuilder().setName('farm').setDescription('🌱 Kebun: tanam & panen')
      .addStringOption(o => o
        .setName('aksi')
        .setDescription('status (default) / tanam / panen'))
      .addStringOption(o => o
        .setName('jenis')
        .setDescription('padi / jagung / cabai / labu (untuk tanam)')),
    new SlashCommandBuilder().setName('beg').setDescription('🥺 Ngemis dapet recehan (cooldown 2,5 menit)'),
    new SlashCommandBuilder().setName('rob').setDescription('😈 Maling koin orang (cooldown 10 menit)')
      .addUserOption(o => o.setName('user').setDescription('Korban').setRequired(true)),
    new SlashCommandBuilder().setName('inv').setDescription('🎒 Lihat isi tas + nilai jual'),
    new SlashCommandBuilder().setName('sell').setDescription('💰 Jual barang dari tas')
      .addStringOption(o => o.setName('barang').setDescription('nama barang atau "all"')),
    new SlashCommandBuilder().setName('shop').setDescription('🛒 Upgrade alat (pancingan/beliung/kapak)')
      .addStringOption(o => o.setName('barang').setDescription('kosongkan untuk lihat, atau "beli rod"')),
  ],

  async execute(i) {
    const map = { fish, mine, chop, farm, beg, rob, inv, sell, shop };
    const fn = map[i.commandName];
    if (!fn) return;
    return fn(i);
  },
};
