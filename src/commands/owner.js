/**
 * 🔒 OWNER — command tersembunyi.
 *
 * Ada 2 tingkat akses:
 *   1) FOUNDER bot (pemilik aplikasi Discord / env OWNER_IDS) → akses tertinggi, semua aksi, bisa di mana saja.
 *   2) OWNER SERVER (pemilik server / punya Administrator) → boleh bangun server-nya sendiri
 *      (build/roles/channels/emoji/say), TIDAK bisa aksi tingkat bot (stats/claim).
 *
 * Privasi: balasan di chat biasa otomatis dihapus (30 detik) dan pesan pemicunya juga dihapus.
 * Di slash → ephemeral (cuma yang ngetik yang lihat). Ada juga `zomai dm` buat kirim panel ke DM.
 */
'use strict';

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { isOwner, ownerIds, addOwner } = require('../utils/owner');
const { buildServer, createRoles, createChannels, createEmojis, seedMessages, ROLES, CATEGORIES, EMOJIS, SEP } = require('../utils/serverBlueprint');
const { fmtDuration } = require('../utils/economy');
const eco = require('../utils/economy');
const bypass = require('../utils/bypass');
const life = require('../utils/life');
const badgesUtil = require('../utils/badges');
const { openTicket } = require('../utils/tickets');
const { errorEmbed } = require('../utils/embed');

const COLOR = 0x2b2d31;
const AUTO_DELETE_MS = 30000;

// ==================== privasi ====================
/** Balasan yang cuma kelihatan 1 orang: ephemeral (slash) atau auto-hapus (chat biasa) */
function makePrivate(interaction) {
  const isText = Boolean(interaction.__message);
  const cleanup = [];
  const priv = {
    isText,
    async reply(payload) {
      if (!isText) return interaction.reply({ ...payload, ephemeral: true });
      const sent = await interaction.reply(payload);
      if (sent) cleanup.push(sent);
      if (interaction.__message?.deletable) cleanup.push(interaction.__message);
      return sent;
    },
    async edit(payload) {
      if (!isText) return interaction.editReply(payload).catch(() => {});
      const sent = await interaction.editReply(payload).catch(() => null);
      if (sent) cleanup.push(sent);
      return sent;
    },
    /** Jadwalkan hapus pesan supaya nggak numpuk di channel */
    autoCleanup(ms = AUTO_DELETE_MS) {
      if (!isText) return;
      setTimeout(() => {
        for (const m of cleanup) m?.delete?.().catch?.(() => {});
      }, ms).unref?.();
    },
  };
  return priv;
}

// ==================== panel ====================
const panelEmbed = (guildCount, tier) => {
  const e = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle('🔒 Owner Panel — Zomai')
    .setDescription(
      tier === 'founder'
        ? 'Kamu **founder bot** — akses tertinggi. Balasan ini cuma kelihatan kamu.'
        : 'Kamu **owner server** — bisa bangun server ini. Balasan ini cuma kelihatan kamu.',
    )
    .addFields(
      ...[
      {
        name: '🏗️ Bangun server',
        value: '`zomai build` — role + pemisah + semua channel + emoji + panel tiket/verify\n`zomai roles` • `zomai channels` • `zomai emoji`',
        inline: false,
      },
      {
        name: '🧰 Lainnya',
        value: '`zomai dm` — kirim panel ini ke DM kamu\n`zomai say <pesan>` — pengumuman\n`zomai tiket` — buka tiket buat kamu\n`zomai bersih` — hapus channel duplikat kosong\n`zomai bypass` — ⚡ matikan/nyalakan cooldown (founder)\n`zomai whoami` — cek ID kamu\n`zomai badges` — pasang ulang badge PNG',
        inline: false,
      },
      tier === 'founder'
        ? { name: '👑 Khusus founder', value: '`zomai stats` — statistik bot\n`zomai claim <kode>` — klaim owner darurat', inline: false }
        : false,
      {
        name: '🧱 Isi build',
        value:
          `**${ROLES.length} role** + **${Object.keys(SEP).length} role pemisah** (OWNER • STAFF TEAM • SPESIAL • BIASA • WARNA)\n` +
          `**${CATEGORIES.length} kategori** • **${CATEGORIES.reduce((a, c) => a + c.channels.length, 0)} channel**\n` +
          `**${EMOJIS.length} emoji kustom** • panel **verifikasi** & **tiket** otomatis`,
        inline: false,
      },
      ].filter(Boolean),
    )
    .setFooter({ text: guildCount ? `Bot ada di ${guildCount} server • hidden command` : 'hidden command' })
    .setTimestamp();
  return e;
};

/** Log progres build dengan throttle */
function makeProgress(priv) {
  const lines = [];
  let last = 0;
  let pending = null;
  const render = async () => {
    last = Date.now();
    const body = lines.slice(-12).join('\n') || '…';
    await priv.edit({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle('🏗️ Membangun server…').setDescription('```\n' + body + '\n```')] });
  };
  return {
    log: msg => {
      lines.push(msg);
      if (Date.now() - last > 1500 && !pending) {
        pending = setTimeout(() => {
          pending = null;
          render();
        }, 100);
      }
    },
    flush: async () => {
      if (pending) {
        clearTimeout(pending);
        pending = null;
      }
      await render();
    },
  };
}

// ==================== command ====================
module.exports = {
  data: new SlashCommandBuilder()
    .setName('owner')
    .setDescription('🔒 Owner only')
    .addStringOption(o => o.setName('aksi').setDescription('build / roles / channels / emoji / say / dm / tiket / bersih / panel').setRequired(false))
    .addStringOption(o => o.setName('isi').setDescription('Teks tambahan (untuk say / claim)').setRequired(false)),
  async execute(interaction) {
    const client = interaction.client;
    const user = interaction.user;
    const guild = interaction.guild;

    const founder = await isOwner(client, user?.id);
    const isServerOwner = Boolean(guild && guild.ownerId === user?.id);
    const isAdmin = Boolean(guild && (interaction.member?.permissions?.has?.(PermissionFlagsBits.Administrator)));
    const canBuild = founder || isServerOwner || isAdmin;
    const priv = makePrivate(interaction);

    // Bukan siapa-siapa → diam total di chat biasa, senyap di slash
    if (!canBuild) {
      if (!interaction.__message) await interaction.reply({ content: '❌ Command ini cuma buat owner server.', ephemeral: true }).catch(() => {});
      return;
    }

    const aksi = (interaction.options.getString('aksi') || 'panel').toLowerCase();
    const isi = interaction.options.getString('isi') || '';
    const tier = founder ? 'founder' : 'server';

    // ---------- panel / dm / whoami ----------
    if (['panel', 'help', 'menu'].includes(aksi)) {
      await priv.reply({ embeds: [panelEmbed(client.guilds.cache.size, tier)] });
      priv.autoCleanup();
      return;
    }

    if (aksi === 'dm') {
      const sent = await user.send({ embeds: [panelEmbed(client.guilds.cache.size, tier)] }).catch(() => null);
      if (interaction.__message) await interaction.__message.delete().catch(() => {});
      if (sent && !interaction.__message) await interaction.reply({ content: '📩 Panel dikirim ke DM kamu.', ephemeral: true }).catch(() => {});
      return;
    }

    if (aksi === 'whoami') {
      const ids = [...(await ownerIds(client))];
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLOR)
            .setTitle('🪪 Akses kamu')
            .setDescription(
              `ID: \`${user.id}\`\n` +
                `Founder bot: ${founder ? '✅ ya' : '—'}\n` +
                `Owner server ini: ${isServerOwner ? '✅ ya' : '—'}\n` +
                `Admin server ini: ${isAdmin ? '✅ ya' : '—'}\n\n` +
                `Founder terdaftar: ${ids.map(i => `\`${i}\``).join(', ') || '—'}`,
            ),
        ],
      });
      priv.autoCleanup();
      return;
    }

    // ---------- khusus founder ----------
    if (aksi === 'claim') {
      const ids = await ownerIds(client);
      if (ids.size > 0 && !founder) {
        await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Owner sudah terdeteksi, claim nggak perlu.')] });
        priv.autoCleanup();
        return;
      }
      const fails = (global.__zomaiClaimFails ||= new Map());
      const rec = fails.get(i.user.id);
      if (rec && rec.until > Date.now()) {
        await priv.reply({ embeds: [errorEmbed('Kebanyakan percobaan. Coba lagi nanti.')] }).catch(() => {});
        priv.autoCleanup();
        return;
      }

      const secret = process.env.OWNER_SECRET || process.env.SETUP_SECRET || '';
      if (!secret) {
        await priv.reply({
          embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Claim dimatikan: `OWNER_SECRET` / `SETUP_SECRET` belum diset di server bot.')],
        });
        priv.autoCleanup();
        return;
      }
      if (isi.trim() !== secret) {
        // brute force? maksimal 5 salah / 15 menit per orang
        const fails = (global.__zomaiClaimFails ||= new Map());
        const rec = fails.get(i.user.id) || { n: 0, until: 0 };
        rec.n += 1;
        if (rec.n >= 5) rec.until = Date.now() + 15 * 60 * 1000;
        fails.set(i.user.id, rec);
        await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Kode salah.')] });
        priv.autoCleanup();
        return;
      }
      fails.delete(i.user.id);
      await addOwner(client, user.id);
      await priv.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setDescription(`✅ <@${user.id}> sekarang founder bot (akses tertinggi).`)] });
      priv.autoCleanup();
      return;
    }

    // ---------- bypass cooldown (khusus founder) ----------
    if (['bypass', 'cd', 'nocd', 'bypasscd'].includes(aksi)) {
      if (!founder) {
        await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Cuma founder bot yang bisa atur bypass cooldown.')] });
        priv.autoCleanup();
        return;
      }
      const mode = isi.trim().toLowerCase();
      const state = bypass.status();
      let enabled = state.enabled;

      if (['on', 'aktif', 'nyala', 'hidup'].includes(mode)) enabled = bypass.setEnabled(true);
      else if (['off', 'mati', 'nonaktif'].includes(mode)) enabled = bypass.setEnabled(false);
      else if (['status', 'cek'].includes(mode)) enabled = state.enabled;
      else enabled = bypass.toggle();

      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(enabled ? 0x57f287 : 0xed4245)
            .setTitle(enabled ? '⚡ Bypass cooldown AKTIF' : '⏳ Bypass cooldown MATI')
            .setDescription(
              `Semua cooldown (daily, work, hunt, fish, mine, chop, farm, beg, rob) ` +
                `${enabled ? '**nol** buat akun ini — spam seenaknya 😎' : 'kembali normal.'}\n\n` +
                `Berlaku untuk: ${[...bypass.ids()].map(i => `\`${i}\``).join(', ')}\n\n` +
                '`zomai bypass on` • `zomai bypass off` • `zomai bypass status`',
            ),
        ],
      });
      priv.autoCleanup();
      return;
    }

    if (aksi === 'stats') {
      if (!founder) {
        await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('`zomai stats` cuma buat founder bot.')] });
        priv.autoCleanup();
        return;
      }
      const ids = [...(await ownerIds(client))];
      const economyUsers = Object.keys(eco.store?.data?.users || {}).length;
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLOR)
            .setTitle('📊 Statistik Zomai')
            .addFields(
              { name: '🏠 Server', value: `${client.guilds.cache.size}`, inline: true },
              { name: '👥 User cache', value: `${client.users.cache.size}`, inline: true },
              { name: '📡 Ping', value: `${Math.round(client.ws.ping)} ms`, inline: true },
              { name: '⏱️ Uptime', value: fmtDuration(client.uptime || 0), inline: true },
              { name: '💰 Data ekonomi', value: `${economyUsers} akun`, inline: true },
              { name: '👑 Founder', value: ids.map(i => `<@${i}>`).join(', ') || '—', inline: false },
            )
            .setTimestamp(),
        ],
      });
      priv.autoCleanup();
      return;
    }

    // ---------- butuh server ----------
    if (!guild) {
      await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Aksi ini cuma bisa di server (bukan DM).')] });
      priv.autoCleanup();
      return;
    }

    if (aksi === 'say') {
      const text = isi.trim();
      if (!text) {
        await priv.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription('Tulis pesannya: `zomai say halo semua`')] });
        priv.autoCleanup();
        return;
      }
      if (interaction.__message) await interaction.__message.delete().catch(() => {});
      else await interaction.reply({ content: '📣 Dikirim.', ephemeral: true }).catch(() => {});
      const safe = text.slice(0, 3900); // batas deskripsi embed 4096
      return interaction.channel.send({
        embeds: [new EmbedBuilder().setColor(0x5865f2).setDescription(safe).setFooter({ text: '📣 Pengumuman' })],
        allowedMentions: { parse: [] }, // jangan bisa ping @everyone lewat pengumuman
      });
    }

    // ---------- bersihin duplikat (channel kosong dobel) ----------
    if (['bersih', 'cleanup', 'bersihin'].includes(aksi)) {
      const dupe = new Map();
      for (const ch of guild.channels.cache.values()) {
        if (ch.type !== 0 && ch.type !== 2) continue;
        const arr = dupe.get(ch.name) || [];
        arr.push(ch);
        dupe.set(ch.name, arr);
      }
      const removed = [];
      for (const [name, list] of dupe) {
        if (list.length < 2) continue;
        for (const ch of list.slice(1)) {
          try {
            const msgs = await ch.messages.fetch({ limit: 1 });
            if (msgs.size === 0) {
              await ch.delete('Zomai: bersihin channel duplikat kosong');
              removed.push(name);
            }
          } catch {}
        }
      }
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(removed.length ? 0x57f287 : 0xfee75c)
            .setDescription(removed.length ? `🧹 Dihapus ${removed.length} channel duplikat kosong:\n${[...new Set(removed)].map(n => `• \`${n}\``).join('\n')}` : '✅ Nggak ada channel duplikat kosong.'),
        ],
      });
      priv.autoCleanup();
      return;
    }

    // ---------- badge PNG (application emoji) ----------
    if (['badges', 'badge'].includes(aksi)) {
      if (!founder) return;
      const hasil = await badgesUtil.install(client);
      if (!hasil.ok) {
        return priv.reply({ embeds: [errorEmbed(`Gagal pasang badge: ${hasil.reason}`)] });
      }
      const baris = hasil.hasil.map(h => `• \`${h.name}\` — ${h.status}`).join('\n');
      return priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xf1c40f)
            .setTitle('🏅 Badge PNG dipasang')
            .setDescription(`${baris}\n\nSekarang \`profile\` pakai ikon PNG, bukan emoji teks.`)
            .setFooter({ text: 'zomai badges • bisa diulang kapan aja' }),
        ],
      });
    }

    // ---------- 🎨 preview visual (khusus founder, nggak muncul di help) ----------
    // Satu pesan Discord maksimal 10 embed DAN 6000 karakter total. Kartu di sini
    // gede-gede, jadi dipecah jadi beberapa pesan biar nggak ditolak ("Invalid Form Body").
    if (['preview', 'pratinjau', 'visual'].includes(aksi)) {
      if (!founder) return; // diam total buat yang bukan founder

      const visual = require('../utils/visual');
      try {
        await visual.refresh(client);
        const belumAda = !visual.tag('coin');
        if (belumAda) visual.install(client).catch(() => {}); // jangan ditunggu, biar command-nya nggak kerasa lama

        // PENTING: cuma command yang BACA-SAJA. Jangan pernah masukin daily/fish/mine/bet —
        // itu ngasih koin & nyetel cooldown beneran, jadi preview bakal ngubah progres.
        const daftar = ['profile', 'balance', 'inv', 'shop', 'leaderboard', 'help', 'botinfo', 'ping'];
        const captured = [];
        const fakeOptions = {
          getString: () => null,
          getInteger: () => null,
          getBoolean: () => null,
          getUser: () => null,
          getChannel: () => null,
          getMember: () => null,
          getRole: () => null,
          getSubcommand: () => null,
          getSubcommandGroup: () => null,
        };
        const facade = {
          client,
          commandName: '',
          user,
          member: interaction.member,
          guild,
          guildId: guild?.id || null,
          channel: interaction.channel,
          createdTimestamp: Date.now(),
          options: fakeOptions,
          reply: async payload => (captured.push(payload), { delete: async () => {} }),
          editReply: async payload => (captured.push(payload), { delete: async () => {} }),
          followUp: async payload => (captured.push(payload), { delete: async () => {} }),
          deferReply: async () => {},
        };

        for (const name of daftar) {
          const cmd = client.commands.get(name);
          if (!cmd) continue;
          facade.commandName = name;
          try {
            await cmd.execute(facade);
          } catch (e) {
            console.warn('[preview] skip', name, e.message);
          }
        }

        // ambil kartu pertama dari tiap command, maksimal 9
        const kartu = [];
        for (const p of captured) {
          for (const e of p.embeds || []) {
            kartu.push(e?.data ? e.data : e);
            if (kartu.length >= 9) break;
          }
          if (kartu.length >= 9) break;
        }

        const legend = new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle('🎨 Preview visual pixel')
          .setDescription(
            'Kartu di bawah ini **dibuat oleh command aslinya** — cuma emoji-nya diganti ikon pixel.\n' +
              `Ikon: **${new Set(Object.values(visual.MAP)).size}** jenis, **${Object.keys(visual.MAP).length}** emoji dipetakan\n` +
              'Preview ini cuma buat kamu (nggak muncul di `help`, orang lain nggak lihat apa pun).' +
              (belumAda ? '\n⏳ Ikon lagi dipasang — kalau masih emoji biasa, coba lagi ~1 menit.' : '')
          )
          .setFooter({ text: 'zomai preview • mode: ' + visual.mode() });

        // 🃏 Kartu dirender jadi PNG: embed nggak bisa dikasih background, jadi
        // kalau client pakai tema transparan wallpaper server nembus ke dalam kartu.
        const cards = require('../utils/card');
        const { AttachmentBuilder } = require('discord.js');
        const files = [];
        const siap = visual.render({ embeds: kartu }).embeds; // emoji → ikon + gaya teks
        for (let i = 0; i < siap.length; i++) {
          try {
            files.push(new AttachmentBuilder(cards.renderEmbed(siap[i]), { name: `zomai-${i + 1}.png` }));
          } catch (e) {
            console.warn('[preview] kartu gagal dirender:', e.message);
          }
        }
        if (!files.length) return priv.reply({ embeds: [legend] });

        const judul =
          '🎨 **Preview visual pixel** — kartu di bawah ini dibuat dari output asli command, ' +
          'cuma dirender jadi gambar biar tampilannya sama di HP, web, dan server mana pun.\n' +
          `Ikon: **${new Set(Object.values(visual.MAP)).size}** jenis • **${Object.keys(visual.MAP).length}** emoji dipetakan • mode: **${visual.mode()}**`;
        const catatan = belumAda ? '\n⏳ Ikon lagi dipasang — kalau masih emoji biasa, coba lagi ~1 menit.' : '';

        for (let i = 0; i < files.length; i += 5) {
          const grup = files.slice(i, i + 5);
          const payload = { files: grup };
          if (i === 0) {
            payload.content = judul + catatan;
            await priv.reply(payload);
            continue;
          }
          const msg = await interaction.channel?.send(payload).catch(() => null);
          if (msg) setTimeout(() => msg.delete().catch(() => {}), 180000).unref?.();
        }
        return;
      } catch (e) {
        console.error('[preview] gagal:', e);
        return priv
          .reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('Preview gagal')
                .setDescription('```\n' + String(e.message || e).slice(0, 500) + '\n```'),
            ],
          })
          .catch(() => {});
      }
    }


    // ---------- panel khusus developer/founder ----------
    if (['dev', 'developer', 'devtools'].includes(aksi)) {
      if (!founder) return; // diam total buat yang bukan founder

      const u = eco.getUser(guild?.id || 'dm', user.id);

      // 🎁 hadiah founder: 1 item DEV tiap jenis, sekali otomatis
      const isiUlang = ['isi', 'give', 'gift'].includes(String(isi || '').toLowerCase());
      if (!u.devGiftAt || isiUlang) {
        for (const item of life.DEV_ALL) life.addItem(u, item, 1);
        u.devGiftAt = Date.now();
        eco.store.touch();
      }

      const items = life.bagList(u).filter(r => r.item.devOnly);
      const daftarItem = items.length
        ? items.map(r => `• ${r.item.name} × **${r.qty}** — ${eco.coins(r.item.value * r.qty)}`).join('\n')
        : '_Belum punya. Mancing / nambang / tebang — 12% chance dapet item DEV._';

      const semua = life.DEV_ALL.map(it => `• ${it.name} — **${eco.coins(it.value)}**`).join('\n');

      return priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xf1c40f)
            .setTitle('👑 Panel Developer — Zomai')
            .setDescription(
              `Akses tertinggi aktif untuk <@${user.id}>.\n` +
                `Badge di profil: **👑 Founder** • **🛠️ Developer**${life.devCount(u) ? ' • **🔒 Kolektor DEV**' : ''}${
                  (u.items?.dev_naga || 0) > 0 ? ' • **🐉 Penjinak Naga**' : ''
                }\n` +
                `Bypass cooldown: ${bypass.active(user.id) ? '**AKTIF ⚡**' : '_mati_ (nyalain: `zomai bypass`)'}`,
            )
            .addFields(
              {
                name: '🎁 Hadiah founder',
                value: isiUlang ? 'Dikasih **1 item DEV tiap jenis** lagi ✅' : 'Kamu dapat **1 item DEV tiap jenis** (sekali). Mau lagi: `zomai dev isi`',
                inline: false,
              },
              { name: '🔒 Item DEV kamu', value: daftarItem.slice(0, 900), inline: false },
              { name: '💠 Harga item DEV', value: semua, inline: false },
              { name: '🌻 Kebun DEV', value: '`farm tanam bunga_dev` — benih **2.500** → panen **18.000** (15 menit)', inline: false },
              { name: '📌 Cara dapet', value: 'Tiap `mancing` / `nambang` / `tebang` ada **12%** chance dapet item DEV (+bonus koin 250–600).', inline: false },
            )
            .setFooter({ text: 'zomai dev • panel ini cuma muncul buat founder bot' })
            .setTimestamp(),
        ],
      });
    }

    if (aksi === 'tiket' || aksi === 'ticket') {
      const { channel, existing } = await openTicket(guild, user, { reason: isi });
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(existing ? 0xfee75c : 0x57f287)
            .setDescription(existing ? `Tiket kamu sudah ada: <#${channel.id}>` : `🎫 Tiket dibuka: <#${channel.id}>`),
        ],
      });
      priv.autoCleanup();
      return;
    }

    const me = guild.members.me;
    const need = PermissionFlagsBits.ManageRoles | PermissionFlagsBits.ManageChannels | PermissionFlagsBits.ManageGuild;
    const canAdmin = me?.permissions.has(PermissionFlagsBits.Administrator);
    if (!canAdmin && me && me.permissions.missing(need).length > 0) {
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setDescription(`Bot butuh permission **Manage Roles + Manage Channels** (atau Administrator).\nKurang: ${me.permissions.missing(need).join(', ')}`),
        ],
      });
      priv.autoCleanup();
      return;
    }

    const progress = makeProgress(priv);
    await priv.reply({ embeds: [new EmbedBuilder().setColor(COLOR).setTitle('🏗️ Membangun server…').setDescription('```\nMulai…\n```')] });

    try {
      let result = { roles: [], channels: [], emojis: [] };
      if (aksi === 'build' || aksi === 'server') {
        result = await buildServer(guild, { log: progress.log });
      } else if (aksi === 'roles') {
        result.roles = await createRoles(guild, progress.log);
      } else if (aksi === 'channels') {
        result.channels = await createChannels(guild, progress.log);
        await seedMessages(guild, progress.log);
      } else if (aksi === 'emoji' || aksi === 'emojis') {
        result.emojis = await createEmojis(guild, progress.log);
      } else {
        await priv.edit({
          embeds: [new EmbedBuilder().setColor(0xed4245).setDescription(`Aksi \`${aksi}\` nggak dikenal.\nPilihan: \`build\`, \`roles\`, \`channels\`, \`emoji\`, \`say\`, \`dm\`, \`tiket\`, \`bersih\`, \`stats\`, \`panel\``)],
        });
        priv.autoCleanup();
        return;
      }

      await progress.flush();
      const total = result.roles.length + result.channels.length + result.emojis.length;
      const embed = new EmbedBuilder()
        .setColor(total ? 0x57f287 : 0xfee75c)
        .setTitle(total ? '✅ Server siap dipakai!' : 'ℹ️ Semua sudah ada')
        .setDescription('Server ini sudah dibangun lengkap. Jalankan `zomai build` lagi kalau ada yang kurang — nggak akan dobel.')
        .addFields(
          { name: '🎭 Role baru', value: result.roles.length ? result.roles.join('\n').slice(0, 1000) : '—', inline: true },
          { name: '📁 Channel baru', value: result.channels.length ? result.channels.join('\n').slice(0, 1000) : '—', inline: true },
          { name: '😄 Emoji baru', value: result.emojis.length ? result.emojis.map(e => `:${e}:`).join(' ') : '—', inline: true },
        )
        .setFooter({ text: 'Role pemisah: 👑 OWNER • 🛡️ STAFF TEAM • ⭐ SPESIAL • 👥 BIASA • 🎨 WARNA' })
        .setTimestamp();
      await priv.edit({ embeds: [embed] });
      priv.autoCleanup(60000);
    } catch (err) {
      console.error('[owner]', err);
      await priv.edit({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('❌ Gagal build')
            .setDescription(`${err.message}\n\nPastikan role bot ada di posisi paling atas dan punya **Manage Roles / Manage Channels**.`),
        ],
      });
      priv.autoCleanup(60000);
    }
  },
};
