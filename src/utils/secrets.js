/**
 * Pembanding secret yang aman (constant-time) + helper buat endpoint HTTP.
 *
 * Dipakai /api/setup, /api/channels, /api/app-info.
 * Secret boleh lewat query `?secret=` (praktis dari HP) atau header `x-zomai-secret`.
 */
'use strict';

const crypto = require('crypto');

/** Bandingkan dua string tanpa bocorin panjang/isi lewat timing. */
function safeEqual(a, b) {
  const A = Buffer.from(String(a ?? ''), 'utf8');
  const B = Buffer.from(String(b ?? ''), 'utf8');
  if (A.length !== B.length) return false;
  return crypto.timingSafeEqual(A, B);
}

function givenSecret(req) {
  let fromQuery = '';
  try {
    fromQuery = new URL(req.url || '/', 'http://x').searchParams.get('secret') || '';
  } catch {}
  const fromHeader = req.headers?.['x-zomai-secret'] || '';
  return String(fromHeader || fromQuery);
}

/**
 * @returns {{ok: true} | {ok: false, code: number, error: string}}
 */
function checkSecret(req, envName = 'SETUP_SECRET') {
  const expected = process.env[envName] || '';
  if (!expected) {
    return { ok: false, code: 503, error: `${envName} belum diset di environment` };
  }
  const given = givenSecret(req);
  if (!given || !safeEqual(given, expected)) {
    return { ok: false, code: 401, error: 'Unauthorized' };
  }
  return { ok: true };
}

module.exports = { safeEqual, givenSecret, checkSecret };
