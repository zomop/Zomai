const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('❓ Daftar semua command'),
  async execute(interaction) {
    const p = (process.env.PREFIX || '.').split(',')[0].trim() || '.';
    const ownerUtil = require('../utils/owner');
    const isDev = await ownerUtil.isOwner(interaction.client, interaction.user?.id).catch(() => false);

    const embed = new EmbedBuilder()
      .setColor(isDev ? 0xf1c40f : 0x5865F2)
      .setTitle('❓ Zomai Bot — Help')
      .setDescription(
        `Bisa pakai **slash** (\`/roblox\`) **atau tanpa slash** cukup ketik nama command-nya.\n` +
          `Contoh: \`roblox builderman\` • \`${p}roblox builderman\` • \`rbx builderman\` — semuanya jalan.\n\n` +
          `📍 Bisa dipakai di **server mana saja** dan juga **lewat DM bot** (chat pribadi). Di DM, ekonomi punya saldo sendiri.\n\n` +
          `🛠️ Punya server sendiri? Owner server bisa ketik \`zomai\` buat bangun server lengkap (role, channel, tiket, verifikasi).`,
      )
      .addFields(
        { name: '🎮 Roblox', value: '`roblox <username>` / `rbx <username>`\n`roblox-search <keyword>`', inline: false },
        { name: '🐙 GitHub', value: '`github-check <username>` / `gh <username>`\n`github <owner/repo>` — info repo\n`github-pr <owner/repo>` — PR terbuka\n`setup-github #channel` — atur notifikasi (admin)', inline: false },
        { name: '💰 Ekonomi (ala owo)', value: '`balance` — saldo & level\n`daily` — hadiah harian + streak\n`work` — kerja dapet koin (45 menit)\n`job [nama]` — pilih pekerjaan\n`hunt` — berburu hewan (30 detik)\n`bet <koin>` — taruhan 48%\n`pay @user <koin>` / `tf` — transfer\n`profile` — kartu profil + banner GIF bergerak\n`leaderboard` / `lb`', inline: false },
        { name: '🖼️ Kartu profil', value: '`profile` / `kartu` — kartu profil: banner GIF animasi, level, badge, peringkat\n`banner` — galeri 8 banner\n`banner neon` `banner galaxy` `banner sakura` …\n`banner beli gold` — beli banner VIP pakai koin\n`banner <link gif>` — banner custom\n`banner off` / `banner random`', inline: false },
        { name: '🎮 Mini games', value: '`slots <taruhan>`\n`rps batu|gunting|kertas [taruhan]`\n`trivia` — jawab di chat, menang 200 koin\n`ship @user` `rate @user`\n`8ball` `coinflip` `dice` `meme`', inline: false },
        { name: '🛠️ Utility', value: '`ping` `avatar` `hd` (profil HD) `ai` (ngobrol sama AI) `serverinfo` `userinfo` `botinfo` `invite`', inline: false },
        { name: '🎫 Bantuan & verifikasi', value: '`tiket` — buka channel privat dengan staff\n`tiket tutup` — tutup tiket\n`verify` — ambil role ✅ Verified (atau klik tombol di #verify)', inline: false },
        { name: '🌱 Game kehidupan', value: '`fish` / `mancing` — mancing (30 dtk)\n`mine` / `nambang` — nambang bijih (45 dtk)\n`chop` / `tebang` — nebang pohon (40 dtk)\n`farm tanam padi` → `farm panen` — kebun\n`beg` / `ngemis` — recehan (2,5 mnt)\n`rob @user` / `maling` — maling koin (10 mnt)\n`inv` `sell all` `shop` — tas, jual barang, upgrade alat', inline: false },
        { name: '🔊 Mode 24/7 (voice)', value: '`247` — Zomai masuk voice channel kamu & stay di sana terus\n`247 status` — cek status\n`247 keluar` — matiin\n_Butuh permission Connect + Speak di channel_', inline: false },
        { name: '🛡️ Moderasi', value: '`kick` `ban` `timeout` `clear` `warn` (butuh permission, khusus server)', inline: false },
        ...(isDev
          ? [
              {
                name: '👑 Khusus Developer (cuma kamu)',
                value:
                  '`zomai dev` — panel developer: item DEV, harga, badge\n' +
                  '`mancing` / `nambang` / `tebang` — **12% chance** dapet item DEV (nilai 3.500–9.000)\n' +
                  '`farm tanam bunga_dev` — 🌻 Bunga Developer: benih 2.500 → panen **18.000**\n' +
                  '`zomai bypass` — matiin cooldown semua game\n' +
                  '`profile` — badge 👑 Founder • 🛠️ Developer • 🔒 Kolektor DEV • 🐉 Penjinak Naga',
                inline: false,
              },
            ]
          : []),
      )
      .setFooter({ text: `Prefix default: ${p} • Zomai Bot v2.0` })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};
