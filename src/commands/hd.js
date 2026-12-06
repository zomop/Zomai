/**
 * 🪪 `hd` — lihat penampakan profil Discord (banner, avatar, role) dalam bentuk
 * gambar HD 1200px, tanpa perlu screenshot + crop sendiri.
 *
 *   zomai hd           → profil kamu
 *   zomai hd @seseorang → profil orang itu (seperti yang dia lihat sendiri)
 */
'use strict';

const { SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const png = require('../utils/png');
const profilecard = require('../utils/profilecard');

/** Label badge dari user flags Discord. */
const BADGE = {
  Staff: 'STAFF',
  Partner: 'PARTNER',
  Hypesquad: 'HYPESQUAD',
  HypeSquadOnlineHouse1: 'BRAVERY',
  HypeSquadOnlineHouse2: 'BRILLIANCE',
  HypeSquadOnlineHouse3: 'BALANCE',
  BugHunterLevel1: 'BUG HUNTER',
  BugHunterLevel2: 'BUG HUNTER GOLD',
  PremiumEarlySupporter: 'EARLY SUPPORTER',
  VerifiedDeveloper: 'VERIFIED DEV',
  ActiveDeveloper: 'ACTIVE DEV',
  CertifiedModerator: 'CERTIFIED MOD',
  VerifiedBot: 'VERIFIED BOT',
};

/** Ambil gambar dari URL Discord jadi buffer RGBA. Gagal → null (pakai fallback). */
async function ambilGambar(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return png.decode(buf);
  } catch {
    return null;
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('hd')
    .setDescription('Lihat profil Discord dalam gambar HD (banner, avatar, role)')
    .addUserOption(o => o.setName('user').setDescription('Orang yang mau dilihat (kosong = kamu)')),

  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const guild = interaction.guild;

    await interaction.deferReply({ ephemeral: Boolean(interaction.__message === undefined) }).catch(() => {});

    // data user (banner cuma ikut kalau di-fetch)
    let user = target;
    try {
      if (typeof target.fetch === 'function') user = await target.fetch(true);
    } catch {}

    // member → tanggal gabung + role
    let member = null;
    if (guild && typeof guild.members?.fetch === 'function') {
      member = await guild.members.fetch(user.id).catch(() => null);
    }

    const [banner, avatar] = await Promise.all([
      ambilGambar(typeof user.bannerURL === 'function' ? user.bannerURL({ extension: 'png', size: 1024, forceStatic: true }) : null),
      ambilGambar(typeof user.displayAvatarURL === 'function' ? user.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true }) : null),
    ]);

    const roles = member
      ? [...member.roles.cache.values()]
          .filter(r => r.id !== guild?.id && !r.name.startsWith('@'))
          .sort((a, b) => b.rawPosition - a.rawPosition)
          .map(r => ({ name: r.name, color: r.hexColor || r.color || 0x99aab5 }))
      : [];

    let badges = [];
    try {
      badges = (user.flags?.toArray?.() || []).map(f => BADGE[f]).filter(Boolean);
    } catch {}

    const buf = profilecard.render({
      nama: member?.displayName || user.displayName || user.username || 'Tanpa Nama',
      handle: user.tag || user.username || 'unknown',
      id: user.id,
      banner,
      avatar,
      dibuat: user.createdAt || null,
      gabung: member?.joinedAt || null,
      roles,
      badges,
      accent: roles[0]?.color || 0x5865f2,
      catatan: user.bot ? 'akun bot' : 'penampakan profil • digambar zomai',
    });

    const file = new AttachmentBuilder(buf, { name: 'profil-hd.png' });
    const isi = {
      content: null,
      files: [file],
      allowedMentions: { parse: [] },
    };

    const sent = interaction.__message === undefined
      ? await interaction.editReply(isi)
      : await interaction.reply(isi);

    // di chat biasa, rapikan setelah 2 menit (biar channel nggak penuh gambar)
    if (interaction.__message !== undefined && sent) {
      setTimeout(() => sent.delete().catch(() => {}), 120000).unref?.();
    }
    return sent;
  },
};
