/**
 * Daftarkan slash command ke Discord (sekali jalan).
 * Buka di browser: https://<project>.vercel.app/api/setup?secret=<SETUP_SECRET>
 *
 * Query opsional:
 *   &guild=<guild_id>  → daftarkan ke server tertentu (langsung muncul, tidak perlu 1 jam)
 *
 * Env: DISCORD_TOKEN, CLIENT_ID, SETUP_SECRET
 */
'use strict';

const crypto = require('crypto');

const commands = require('./commands');

function send(res, code, obj) {
  if (res.headersSent) return;
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj, null, 2));
}

function query(req) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    return Object.fromEntries(url.searchParams.entries());
  } catch {
    return {};
  }
}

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

// Lockout ringan: 8 percobaan salah / 10 menit per IP → 429 (anti brute-force secret)
const FAILS = new Map();
function ipOf(req) {
  return String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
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
  const q = query(req);
  if (lockedOut(req)) return send(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi nanti.' });

  const auth = checkSecret(req, 'SETUP_SECRET');
  if (!auth.ok) {
    noteFail(req);
    return send(res, auth.code, { error: auth.error === 'Unauthorized' ? 'Unauthorized' : auth.error });
  }

  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.CLIENT_ID;
  if (!token || !clientId) return send(res, 500, { error: 'DISCORD_TOKEN / CLIENT_ID belum diset di Vercel' });

  const guild = q.guild;
  const url = guild
    ? `https://discord.com/api/v10/applications/${clientId}/guilds/${guild}/commands`
    : `https://discord.com/api/v10/applications/${clientId}/commands`;

  try {
    const r = await fetch(url, {
      method: 'PUT',
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'ZomaiBot/1.0' },
      body: JSON.stringify(commands),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('[setup] discord menolak:', r.status, JSON.stringify(body).slice(0, 200));
      return send(res, 500, { ok: false, error: 'Discord menolak pendaftaran command' });
    }

    const host = req.headers['x-forwarded-host'] || req.headers.host || '';
    return send(res, 200, {
      ok: true,
      scope: guild ? `guild ${guild}` : 'global',
      registered: Array.isArray(body) ? body.length : commands.length,
      message: guild ? 'Command langsung muncul di server itu. Buka Discord, ketik /ping.' : 'Command global terdaftar (bisa perlu sampai 1 jam).',
      interactions_endpoint_url: host ? `https://${host}/api/interactions` : null,
      github_webhook_url: host ? `https://${host}/api/github-webhook` : null,
      catatan: 'Tempel interactions_endpoint_url ke Discord Developer Portal → General Information → Interactions Endpoint URL.',
    });
  } catch (e) {
    console.error('[setup] fetch gagal:', e.message);
    return send(res, 500, { ok: false, error: 'Internal error' });
  }
}

module.exports = async (req, res) => {
  try {
    return await handle(req, res);
  } catch (e) {
    console.error('[setup] fatal:', e);
    return send(res, 500, { error: 'Internal error' });
  }
};
