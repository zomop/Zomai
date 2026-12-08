const { Events, ActivityType } = require('discord.js');
const owner = require('../utils/owner');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`✅ Logged in as ${client.user.tag} (${client.user.id})`);
    console.log(`📊 Serving ${client.guilds.cache.size} guild(s)`);
    console.log(`📩 Siap dipakai di DM siapa saja (command tanpa slash)`);
    const prefix = (process.env.PREFIX || '.').split(',')[0].trim() || '.';
    client.user.setActivity(`${prefix}help • bisa di DM`, { type: ActivityType.Watching });


    owner
      .ownerIds(client)
      .then(ids => ids.size && console.log(`👑 Owner: ${[...ids].join(', ')}`))
      .catch(() => {});

    // 🏅 Badge PNG: pastikan emoji aplikasi udah ke-upload (sekali, diam-diam)
    setTimeout(() => {
      const badges = require('../utils/badges');
      badges
        .install(client)
        .then(r => {
          if (!r.ok) return;
          const baru = r.hasil.filter(h => h.status.includes('baru'));
          if (baru.length) console.log(`🏅 Badge PNG dipasang: ${baru.map(b => b.name).join(', ')}`);
        })
        .catch(() => {});
    }, 6000);

    // 🎨 Ikon pixel: kalau VISUAL_MODE nyala, pastikan application emoji udah ada
    setTimeout(() => {
      const visual = require('../utils/visual');
      if (visual.mode() === 'off') return;
      visual
        .install(client)
        .then(r => {
          if (!r.ok) return console.warn('[visual] ikon nggak dipasang:', r.reason);
          const baru = r.hasil.filter(h => h.status.includes('baru'));
          if (baru.length) console.log(`🎨 Ikon pixel dipasang: ${baru.length} (${visual.mode()})`);
        })
        .catch(() => {});
    }, 9000);

    // 🧩 Slash command: samakan daftar di Discord dengan isi src/commands.
    // Dulu ini manual (`npm run deploy`), jadi command baru kayak /hd bisa
    // "nggak ada" di Discord padahal kodenya sudah jalan.
    setTimeout(() => {
      const slashSync = require('../utils/slashSync');
      slashSync
        .sync(client)
        .then(r => {
          if (!r.ok) return console.warn(`[slash] nggak disinkron: ${r.reason || r.status}`);
          const guild = r.guild?.length ? ` + instan di ${r.guild.length} server` : '';
          if (r.status === 'sama') {
            console.log(`🧩 Slash command sinkron (${r.jumlah}, nggak ada perubahan)${guild}`);
            return;
          }
          console.log(`🧩 Slash command diperbarui: ${r.jumlah} → ${r.target}${guild}`);
        })
        .catch(e => console.warn('[slash] error:', e.message));
    }, 12000);

    // 📮 Laporan startup ke founder — biar bisa didiagnosa tanpa buka Actions.
    // Isinya: jumlah command, hasil sinkron slash (termasuk error-nya), status AI.
    if (String(process.env.DIAG_DM || '1') !== '0') {
      setTimeout(async () => {
        try {
          const slashSync = require('../utils/slashSync');
          const ai = require('../utils/ai');
          const ownerUtil = require('../utils/owner');
          const r = slashSync.statusTerakhir();
          const kunci = String(process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '').trim();

          const baris = [
            '🟢 **Zomai nyala**',
            `• command ke-load: ${client.commands.size}`,
            r
              ? `• slash sync: ${r.jumlah} command → ${r.target}${r.guild?.length ? ` + instan di ${r.guild.length} guild` : ''}`
              : '• slash sync: belum jalan / gagal total',
            ...((r && r.gagal) || []).map(g => `  ⚠️ ${g.target}: ${g.error}`),
            ...(r && r.reason ? [`  ⚠️ ${r.reason}`] : []),
            `• AI: ${ai.aktif() ? `aktif (${ai.model()}, key ${kunci.slice(0, 3)}… ${kunci.length} char)` : 'mati (AI_API_KEY kosong)'}`,
            `• server: ${client.guilds.cache.size}`,
          ].join('\n');

          for (const id of [...(await ownerUtil.ownerIds(client))].slice(0, 2)) {
            const user = await client.users.fetch(id).catch(() => null);
            await user?.send({ content: baris, allowedMentions: { parse: [] } }).catch(() => {});
          }
        } catch (e) {
          console.warn('[lapor] gagal kirim:', e.message);
        }
      }, 20000);
    }

    // Mode 24/7 voice: masuk lagi ke channel yang disimpan (kalau ada)
    setTimeout(() => {
      try {
        const vc247 = require('../utils/voice247');
        vc247.restore(client).catch(e => console.warn('[vc247] restore gagal:', e.message));
      } catch (e) {
        console.warn('⚠️ Fitur 24/7 voice nggak bisa dimuat:', e.message);
      }
    }, 3000);
  },
};
