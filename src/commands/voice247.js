/**
 * 🔊 24/7 — biar Zomai nempel di voice channel terus.
 *
 *   247              → masuk ke voice channel kamu sekarang, stay terus
 *   247 status       → cek status
 *   247 keluar       → keluar & matikan mode 24/7
 */
'use strict';

const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require('discord.js');
const { errorEmbed } = require('../utils/embed');
const ownerUtil = require('../utils/owner');
const { makePrivate } = require('../utils/private');

const COLOR = 0x5865f2;
const STOP = ['keluar', 'off', 'stop', 'mati', 'leave', 'keluar247', 'close'];
const STATUS = ['status', 'cek', 'info'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('247')
    .setDescription('🔊 Bikin Zomai stay di voice channel 24/7')
    .addStringOption(o =>
      o.setName('aksi').setDescription('masuk (default) / status / keluar'),
    ),

  async execute(i) {
    const priv = makePrivate(i);
    const aksi = (i.options.getString('aksi') || 'masuk').toLowerCase().trim();

    let vc;
    try {
      vc = require('../utils/voice247');
    } catch (e) {
      return priv.reply({
        embeds: [errorEmbed(`Fitur voice belum siap di bot ini (library voice gagal dimuat).\n\`${e.message}\``)],
      });
    }

    if (!i.guild) {
      return priv.reply({ embeds: [errorEmbed('Mode 24/7 cuma bisa dipakai di dalam server (bukan DM).')] });
    }

    // ---------- status ----------
    if (STATUS.includes(aksi)) {
      const st = vc.status(i.guild.id);
      const embed = new EmbedBuilder()
        .setColor(st.active ? 0x57f287 : 0xfee75c)
        .setTitle(st.active ? '🔊 Mode 24/7 aktif' : '🔇 Mode 24/7 mati')
        .addFields(
          { name: '📌 Channel', value: st.channelId ? `<#${st.channelId}>` : '—', inline: true },
          { name: '🔗 Koneksi', value: st.connected ? '✅ nyambung' : '❌ belum nyambung', inline: true },
          { name: '⏱️ Sejak', value: st.since ? `<t:${Math.floor(st.since / 1000)}:R>` : '—', inline: true },
        )
        .setFooter({ text: 'Masuk: 247 • Keluar: 247 keluar' });
      await priv.reply({ embeds: [embed] });
      priv.autoCleanup(45 * 1000);
      return;
    }

    // ---------- keluar ----------
    if (STOP.includes(aksi)) {
      const wasActive = vc.status(i.guild.id).active;
      vc.leave(i.guild.id);
      await priv.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('🔇 Mode 24/7 dimatikan')
            .setDescription(wasActive ? 'Zomai udah keluar dari voice channel.' : 'Memang lagi nggak di voice channel.'),
        ],
      });
      priv.autoCleanup(20 * 1000);
      return;
    }

    // ---------- masuk ----------
    await priv.defer();

    const member = i.member || (await i.guild.members.fetch(i.user.id).catch(() => null));
    const channel = member?.voice?.channel;
    if (!channel) {
      return priv.reply({
        embeds: [errorEmbed('Masuk ke voice channel dulu, baru ketik `247`.')],
      });
    }

    // Kalau bot udah 24/7 di channel lain, cuma staff (Manage Server) / founder
    // yang boleh mindahin. Member biasa nggak bisa "nyulik" bot.
    const st = vc.status(i.guild.id);
    if (st.active && st.channelId !== channel.id) {
      const isStaff = Boolean(i.member?.permissions?.has?.(PermissionsBitField.Flags.ManageGuild));
      const isFounder = await ownerUtil.isOwner(i.client, i.user.id).catch(() => false);
      if (!isStaff && !isFounder) {
        return priv.reply({
          embeds: [
            errorEmbed(
              `Zomai sudah 24/7 di <#${st.channelId}>.\nCuma **staff** (punya izin *Manage Server*) yang bisa mindahin.`,
            ),
          ],
        });
      }
    }

    const me = i.guild.members.me || (await i.guild.members.fetchMe().catch(() => null));
    const perms = channel.permissionsFor?.(me);
    const need = [PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.Speak];
    if (perms && !perms.has(need)) {
      const missing = perms.missing(need).map(p => `\`${p}\``).join(', ');
      return priv.reply({
        embeds: [
          errorEmbed(
            `Aku nggak bisa masuk **${channel.name}**.\nPermission kurang: ${missing}\n\n` +
              'Kasih role bot permission **Connect** + **Speak** di channel itu, lalu coba lagi.',
          ),
        ],
      });
    }

    try {
      const { already } = await vc.join(i.guild, channel);
      const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(already ? '🔊 Udah nempel di sini' : '🔊 Mode 24/7 aktif')
        .setDescription(
          `Zomai masuk ke **${channel.name}** dan bakal stay di sana terus.\n\n` +
            '• Koneksi putus / bot dipindah → otomatis balik\n' +
            '• Bot restart (tiap ±6 jam) → otomatis masuk lagi\n\n' +
            'Matiin: `247 keluar`',
        )
        .setFooter({ text: 'Bot dalam mode deaf (nggak dengerin) biar ringan' });
      await priv.reply({ embeds: [embed] });
      priv.autoCleanup(60 * 1000);
    } catch (e) {
      console.error('[247]', e);
      await priv.reply({
        embeds: [
          errorEmbed(
            `Gagal masuk voice: ${e.message}\n\n` +
              'Cek: permission **Connect + Speak** di channel, dan pastikan bot sudah di-invite dengan scope voice.',
          ),
        ],
      });
    }
  },
};
