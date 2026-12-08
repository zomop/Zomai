/**
 * 🧠 `ai` — ngobrol sama model bahasa (OpenAI / OpenRouter / Gemini / Ollama,
 * apa pun yang endpoint-nya kompatibel OpenAI).
 *
 *   ai jelasin singkat apa itu RAII
 *   ai reset        → hapus riwayat obrolan
 *
 * Kuncinya BUKAN di kode, tapi di environment:
 *   AI_API_KEY, AI_BASE_URL, AI_MODEL, AI_MODE (off|owner|all)
 */
'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const ai = require('../utils/ai');
const owner = require('../utils/owner');

/** Potong teks panjang jadi beberapa bagian biar nggak kena limit 2000 char. */
function potong(teks, maks = 1800) {
  const out = [];
  let sisa = String(teks);
  while (sisa.length > maks) {
    let potongDi = sisa.lastIndexOf('\n', maks);
    if (potongDi < maks * 0.6) potongDi = sisa.lastIndexOf(' ', maks);
    if (potongDi <= 0) potongDi = maks;
    out.push(sisa.slice(0, potongDi));
    sisa = sisa.slice(potongDi).replace(/^\n/, '');
  }
  if (sisa.trim()) out.push(sisa);
  return out;
}

/** Ringkasan hasil sinkronisasi slash command (buat diagnosa). */
function ringkasSync() {
  try {
    const r = require('../utils/slashSync').statusTerakhir();
    if (!r) return 'belum jalan';
    const gagal = (r.gagal || []).map(g => `⚠️ ${g.target}: ${g.error}`).join('\n');
    return `${r.jumlah} command → \`${r.target}\`${r.guild?.length ? ` + instan di ${r.guild.length} guild` : ''}${gagal ? `\n${gagal}` : ''}`;
  } catch (e) {
    return `error: ${e.message}`;
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ai')
    .setDescription('Ngobrol sama AI (butuh AI_API_KEY di environment)')
    .addStringOption(o => o.setName('pesan').setDescription('Yang mau ditanya (kosong = lihat status mode AI)'))
    .addBooleanOption(o => o.setName('reset').setDescription('Hapus riwayat obrolan dulu')),

  async execute(interaction) {
    const client = interaction.client;
    const userId = interaction.user?.id;

    if (ai.mode() === 'off') {
      return interaction.reply({ content: '🧠 Mode AI lagi dimatikan (`AI_MODE=off`).', ephemeral: true });
    }

    if (ai.mode() === 'owner') {
      const boleh = await owner.isOwner(client, userId).catch(() => false);
      if (!boleh) {
        return interaction.reply({
          content: '🔒 Mode AI ini khusus owner. Bilang ke founder kalau mau dibuka buat semua (`AI_MODE=all`).',
          ephemeral: true,
        });
      }
    }

    if (!ai.aktif()) {
      return interaction.reply({
        content:
          '🔑 `AI_API_KEY` belum diset.\n' +
          'Tambahkan secret `AI_API_KEY` (dan opsional `AI_MODEL`, `AI_BASE_URL`) lalu restart bot.',
        ephemeral: true,
      });
    }

    const opsi = interaction.options;
    const reset = typeof opsi.getBoolean === 'function' ? opsi.getBoolean('reset') : false;
    if (reset) ai.reset(userId);

    const pesan = String(opsi.getString('pesan') || '').trim();

    // Tanpa pertanyaan (atau nanya "status") → tampilkan konfigurasi, bukan nembak API.
    if (!pesan || /^(status|cek|ping|info)$/i.test(pesan)) {
      const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('🧠 Status mode AI')
        .addFields(
          { name: 'Gerbang', value: `\`${ai.mode()}\``, inline: true },
          { name: 'Model', value: `\`${ai.model()}\``, inline: true },
          { name: 'Key', value: key ? `✅ ada (${key.length} karakter, awalan \`${key.slice(0, 3)}…\`)` : '❌ belum diset', inline: true },
          { name: 'Base URL', value: `\`${(process.env.AI_BASE_URL || 'https://api.abliteration.ai/v1')}\``, inline: false },
          { name: 'Channel auto', value: `\`${process.env.AI_CHANNELS || '-'}\``, inline: true },
          { name: 'Reasoning', value: `\`${process.env.AI_REASONING || 'none'}\``, inline: true },
          { name: 'Slash sync', value: ringkasSync(), inline: false }
        )
        .setFooter({ text: 'ai • mode owner = cuma founder' });
      return interaction.reply({ embeds: [embed], ephemeral: true }).catch(() => {});
    }

    await interaction.deferReply({ ephemeral: Boolean(interaction.__message === undefined) }).catch(() => {});

    const hasil = await ai.chat(userId, pesan);
    if (!hasil.ok) {
      const embed = new EmbedBuilder()
        .setColor(0xed4245)
        .setDescription(`❌ AI gagal jawab: ${String(hasil.error).slice(0, 300)}`);
      return interaction.editReply({ embeds: [embed] }).catch(() => {});
    }

    const bagian = potong(hasil.teks);
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: `🧠 ${hasil.model}` })
      .setDescription(bagian[0])
      .setFooter({ text: 'ai • riwayat obrolan diinget selama bot nyala' });

    const sent = await interaction.editReply({ embeds: [embed] }).catch(() => null);
    for (const lanjut of bagian.slice(1)) {
      await interaction.followUp({ content: lanjut }).catch(() => {});
    }
    return sent;
  },
};
