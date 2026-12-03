/**
 * Cek konfigurasi aplikasi Discord milik bot (intent, jumlah server, dll).
 * Buka: https://<project>.vercel.app/api/app-info?secret=<SETUP_SECRET>
 */
'use strict';

const crypto = require('crypto');

function send(res, code, obj) {
  if (res.headersSent) return;
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj, null, 2));
}


const FLAG_MESSAGE_CONTENT = 1 << 18; // 262144
const FLAG_MESSAGE_CONTENT_LIMITED = 1 << 19; // 524288

// --- secret check (constant-time) ---
// Catatan: .vercelignore membuang folder src/, jadi helper ini di-inline per fungsi.
function safeEqual(a, b) {
  const A = Buffer.from(String(a ?? ''), 'utf8');
  const B = Buffer.from(String(b ?? ''), 'utf8');
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}
function checkSecret(req, envName = 'SETUP_SECRET') {
  const expected = process.env[envName] || '';
  if (!expected) return { ok: false, code: 503, error: `${envName} belum diset di environment` };
  let given = '';
  try {
    given = new URL(req.url || '/', 'http://x').searchParams.get('secret') || '';
  } catch {}
  given = String(req.headers?.['x-zomai-secret'] || given);
  if (!given || !safeEqual(given, expected)) return { ok: false, code: 401, error: 'Unauthorized' };
  return { ok: true };
}

// --- anti brute-force secret: 8 percobaan salah / 10 menit per IP → 429 ---
const FAILS = new Map();
function ipOf(req) {
  return String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || '').split(',')[0].trim() || 'unknown';
}
function lockedOut(req) {
  const rec = FAILS.get(ipOf(req));
  return Boolean(rec && rec.until > Date.now());
}
function noteFail(req) {
  const ip = ipOf(req);
  const rec = FAILS.get(ip) || { n: 0, until: 0 };
  rec.n += 1;
  if (rec.n >= 8) {
    rec.until = Date.now() + 10 * 60 * 1000;
    rec.n = 0;
  }
  FAILS.set(ip, rec);
  if (FAILS.size > 1000) FAILS.clear();
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (lockedOut(req)) return send(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi nanti.' });

  const auth = checkSecret(req, 'SETUP_SECRET');
  if (!auth.ok) {
    if (auth.code === 401) noteFail(req);
    return send(res, auth.code, { error: auth.error });
  }

  const token = process.env.DISCORD_TOKEN;
  const headers = { Authorization: `Bot ${token}`, 'User-Agent': 'ZomaiBot/1.0' };

  const [appRes, guildsRes] = await Promise.all([
    fetch('https://discord.com/api/v10/applications/@me', { headers }),
    fetch('https://discord.com/api/v10/users/@me/guilds', { headers }),
  ]);

  const app = appRes.ok ? await appRes.json() : {};
  const guilds = guildsRes.ok ? await guildsRes.json() : [];
  const flags = app.flags || 0;

  // Pemilik aplikasi = owner bot (hidden command `zomai` aktif untuk akun ini)
  const owner = app.owner ? app.owner.ownerId || (app.owner.members ? null : app.owner.id) : null;
  const ownerIds = [
    ...(owner ? [owner] : []),
    ...String(process.env.OWNER_IDS || '')
      .split(/[,\s]+/)
      .filter(Boolean),
  ];

  return send(res, 200, {
    bot: `${app.name}#${app.discriminator || ''}`,
    owner_id: owner,
    owner_ids: ownerIds,
    owner_note: owner
      ? `Akun ${owner} = owner bot → ketik \`zomai\` di chat (juga bisa lewat DM) buat buka panel owner.`
      : 'Owner belum kedetect — isi env OWNER_IDS, atau ketik `zomai claim <kode>` lewat DM.',
    team: app.team ? { name: app.team.name, members: (app.team.members || []).length } : null,
    bot_id: app.id,
    servers: Array.isArray(guilds) ? guilds.map(g => ({ id: g.id, name: g.name })) : [],
    server_count: Array.isArray(guilds) ? guilds.length : null,
    message_content_intent: Boolean(flags & (FLAG_MESSAGE_CONTENT | FLAG_MESSAGE_CONTENT_LIMITED)),
    note: Boolean(flags & (FLAG_MESSAGE_CONTENT | FLAG_MESSAGE_CONTENT_LIMITED))
      ? 'Command tanpa slash AKTIF ✅'
      : 'Command tanpa slash BELUM aktif — nyalakan Message Content Intent di Developer Portal → Bot.',
    raw_flags: flags,
  });
}

module.exports = async (req, res) => {
  try {
    return await handle(req, res);
  } catch (e) {
    console.error('[app-info] fatal:', e);
    return send(res, 500, { error: 'Internal error' });
  }
};
