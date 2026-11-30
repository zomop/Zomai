/**
 * 🔊 Mode 24/7 — bot selalu nempel di voice channel.
 *
 * Cara kerja:
 *  - join pakai @discordjs/voice (selfDeaf, biar ringan)
 *  - play "kesunyian" terus-menerus: Discord motong koneksi voice yang nggak
 *    ngirim paket audio, jadi kita kirim frame sunyi (PCM → Opus via opusscript)
 *  - kalau koneksi putus / bot dipindah → otomatis nyambung lagi
 *  - channel disimpan di data/vc247.json → setelah bot restart (Actions 6 jam),
 *    otomatis masuk lagi ke channel yang sama
 */
'use strict';

const { Readable } = require('stream');
const {
  AudioPlayerStatus,
  StreamType,
  VoiceConnectionStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  getVoiceConnection,
  joinVoiceChannel,
} = require('@discordjs/voice');

const { Store } = require('./store');

const store = new Store('data/vc247.json', { guilds: {} });

const players = new Map(); // guildId → AudioPlayer
const rejoinTimers = new Map(); // guildId → Timeout
const monitors = new Map(); // guildId → Interval (cek kesehatan tiap menit)

// 20ms stereo 16-bit 48kHz = 960 sample × 2 ch × 2 byte
const FRAME_BYTES = 960 * 2 * 2;
const ONE_SECOND = FRAME_BYTES * 50;

/** Stream sunyi tanpa henti (dipakai biar koneksi voice nggak dianggap idle). */
function silenceStream() {
  const buf = Buffer.alloc(ONE_SECOND);
  let stopped = false;
  return new Readable({
    read() {
      if (stopped) return this.push(null);
      this.push(buf);
    },
    destroy(err, cb) {
      stopped = true;
      cb(err);
    },
  });
}

const enabled = guildId => Boolean(store.data.guilds?.[guildId]?.channelId);

function remember(guildId, channelId) {
  store.data.guilds = store.data.guilds || {};
  // nggak berubah → jangan bikin commit data baru tiap restart
  if (store.data.guilds[guildId]?.channelId === channelId) return;
  store.data.guilds[guildId] = { channelId, since: Date.now() };
  store.touch();
  store.flush().catch(() => {});
}

function forget(guildId) {
  if (store.data.guilds?.[guildId]) {
    delete store.data.guilds[guildId];
    store.touch();
    store.flush().catch(() => {});
  }
}

/**
 * Cek kesehatan tiap menit: kalau koneksi hilang / nggak ready / channel dihapus,
 * langsung nyambung lagi. Ini yang bikin bot "nempel terus" walau putus sebentar.
 */
function startMonitor(guild, channelId) {
  if (monitors.has(guild.id)) return;
  const timer = setInterval(async () => {
    if (!enabled(guild.id)) {
      clearInterval(timer);
      monitors.delete(guild.id);
      return;
    }
    const connection = getVoiceConnection(guild.id);
    if (connection && connection.state.status === VoiceConnectionStatus.Ready) return;

    try {
      const channel =
        guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
      if (!channel) {
        console.warn('[vc247] channel hilang, mode 24/7 dimatikan');
        forget(guild.id);
        clearInterval(timer);
        monitors.delete(guild.id);
        return;
      }
      await join(guild, channel);
      console.log(`[vc247] ♻️ monitor: nyambung lagi ke #${channel.name}`);
    } catch (e) {
      console.warn('[vc247] monitor gagal nyambung:', e.message);
    }
  }, 60_000);
  timer.unref?.();
  monitors.set(guild.id, timer);
}

function stopMonitor(guildId) {
  const t = monitors.get(guildId);
  if (t) clearInterval(t);
  monitors.delete(guildId);
}

function stopPlayer(guildId) {
  const player = players.get(guildId);
  if (player) {
    try {
      player.stop(true);
    } catch {}
    players.delete(guildId);
  }
}

function clearRejoin(guildId) {
  const t = rejoinTimers.get(guildId);
  if (t) clearTimeout(t);
  rejoinTimers.delete(guildId);
}

function playSilence(connection, guildId) {
  let player = players.get(guildId);
  if (!player) {
    player = createAudioPlayer({ behaviors: { noSubscriber: 'pause' } });
    players.set(guildId, player);
  }
  player.removeAllListeners(AudioPlayerStatus.Idle);
  player.on(AudioPlayerStatus.Idle, () => {
    // stream berakhir (mestinya nggak) → putar ulang
    if (!enabled(guildId)) return;
    try {
      player.play(createAudioResource(silenceStream(), { inputType: StreamType.Raw }));
    } catch {}
  });
  player.play(createAudioResource(silenceStream(), { inputType: StreamType.Raw }));
  connection.subscribe(player);
  return player;
}

function scheduleRejoin(guild, channelId, delay = 3000) {
  clearRejoin(guild.id);
  const t = setTimeout(async () => {
    if (!enabled(guild.id)) return;
    try {
      const channel = guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
      if (!channel) return forget(guild.id);
      await join(guild, channel);
      console.log(`[vc247] nyambung lagi ke #${channel.name}`);
    } catch (e) {
      console.warn('[vc247] gagal nyambung lagi:', e.message);
    }
  }, delay);
  t.unref?.();
  rejoinTimers.set(guild.id, t);
}

/**
 * Masuk ke voice channel dan stay di sana.
 * @returns {Promise<{connection: import('@discordjs/voice').VoiceConnection, already: boolean}>}
 */
async function join(guild, channel) {
  if (!guild?.voiceAdapterCreator) throw new Error('Server ini tidak mendukung voice (shard belum siap?).');
  if (!channel?.isVoiceBased?.()) throw new Error('Channel itu bukan voice channel.');

  const existing = getVoiceConnection(guild.id);
  if (existing && existing.joinConfig?.channelId === channel.id && existing.state.status !== VoiceConnectionStatus.Destroyed) {
    remember(guild.id, channel.id);
    return { connection: existing, already: true };
  }
  if (existing) {
    try {
      existing.destroy();
    } catch {}
    stopPlayer(guild.id);
  }

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true,
    selfMute: false,
    debug: Boolean(process.env.VOICE_DEBUG),
  });

  remember(guild.id, channel.id);

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
  } catch (e) {
    // jangan langsung nyerah: biarkan library nyoba, tapi laporkan
    console.warn('[vc247] belum ready dalam 20 detik:', e.message);
  }

  playSilence(connection, guild.id);
  startMonitor(guild, channel.id);

  connection.on(VoiceConnectionStatus.Disconnected, async () => {
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
      ]);
      console.log('[vc247] nyambung ulang otomatis…');
    } catch {
      try {
        connection.destroy();
      } catch {}
      stopPlayer(guild.id);
      if (enabled(guild.id)) scheduleRejoin(guild, channel.id);
    }
  });

  connection.on(VoiceConnectionStatus.Destroyed, () => {
    stopPlayer(guild.id);
    if (enabled(guild.id)) scheduleRejoin(guild, channel.id, 5000);
  });

  return { connection, already: false };
}

/** Keluar dari voice + matikan mode 24/7 */
function leave(guildId) {
  clearRejoin(guildId);
  stopMonitor(guildId);
  forget(guildId);
  stopPlayer(guildId);
  const connection = getVoiceConnection(guildId);
  if (connection) {
    try {
      connection.destroy();
    } catch {}
    return true;
  }
  return false;
}

/** Info mode 24/7 di satu server */
function status(guildId) {
  const rec = store.data.guilds?.[guildId];
  const connection = getVoiceConnection(guildId);
  return {
    active: Boolean(rec?.channelId),
    channelId: rec?.channelId || null,
    since: rec?.since || null,
    connected: Boolean(connection) && connection.state.status === VoiceConnectionStatus.Ready,
  };
}

/** Dipanggil saat bot online: masuk lagi ke semua channel yang disimpan */
async function restore(client) {
  try {
    await store.load();
  } catch {}
  const guilds = store.data.guilds || {};
  for (const [guildId, rec] of Object.entries(guilds)) {
    try {
      const guild = client.guilds.cache.get(guildId) || (await client.guilds.fetch(guildId).catch(() => null));
      if (!guild) continue;
      const channel =
        guild.channels.cache.get(rec.channelId) || (await guild.channels.fetch(rec.channelId).catch(() => null));
      if (!channel) {
        console.warn(`[vc247] channel ${rec.channelId} sudah nggak ada di ${guild.name}`);
        forget(guildId);
        continue;
      }
      await join(guild, channel);
      console.log(`[vc247] 🔁 masuk lagi ke #${channel.name} (${guild.name})`);
    } catch (e) {
      console.warn(`[vc247] restore ${guildId} gagal:`, e.message);
    }
  }
}

module.exports = { join, leave, status, restore, store, enabled, forget, startMonitor };
