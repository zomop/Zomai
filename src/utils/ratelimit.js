/**
 * Anti-spam command (in-memory).
 *
 * Batas: maksimal 6 command per 10 detik per user, dan maksimal 1 hal yang sama
 * (mis. `fish` 10x beruntun) per 3 detik. Bukan pengganti cooldown game —
 * ini jaring pengaman biar bot nggak dibombardir (hemat kuota GitHub Actions
 * dan nggak bikin data ke-flush terus).
 */
'use strict';

const WINDOW_MS = 10_000;
const MAX_IN_WINDOW = 6;
const SAME_CMD_MS = 3000;

const buckets = new Map(); // userId → { hits: number[], last: Map<cmd, ts> }

function limited(userId, commandName = '') {
  const id = String(userId || '');
  if (!id) return false;

  const now = Date.now();
  let b = buckets.get(id);
  if (!b) {
    b = { hits: [], last: new Map() };
    buckets.set(id, b);
  }

  // buang yang udah lewat jendela
  b.hits = b.hits.filter(t => now - t < WINDOW_MS);
  if (b.hits.length >= MAX_IN_WINDOW) return true;

  if (commandName) {
    const prev = b.last.get(commandName) || 0;
    if (now - prev < SAME_CMD_MS) return true;
    b.last.set(commandName, now);
  }

  b.hits.push(now);

  // bersihin bucket yang udah lama biar memori nggak numpuk
  if (buckets.size > 500) {
    for (const [key, val] of buckets) {
      if (!val.hits.length) buckets.delete(key);
    }
  }
  return false;
}

function reset(userId) {
  buckets.delete(String(userId || ''));
}

module.exports = { limited, reset, WINDOW_MS, MAX_IN_WINDOW };
