/**
 * Regression test keamanan Zomai — pakai runner bawaan Node (`node --test`), tanpa dependency baru.
 *
 * Cakupan:
 *   1. Enkripsi data (AES-256-GCM): round-trip, deteksi tamper, envelope korup
 *   2. Store: nggak boleh nulis plaintext ke repo publik, kunci salah = terkunci
 *   3. github-channels: tersimpan terenkripsi + migrasi format lama
 *   4. API: 405 method, 401 secret, 429 lockout, 200 dengan secret benar
 *   5. Interactions: anti-replay (timestamp kedaluwarsa ditolak)
 *
 * Jalankan: npm test
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'zomai-test-'));
}

/** req/res palsu ala Vercel serverless */
function fakeReq({ method = 'GET', url = '/api/x', headers = {}, body = '' } = {}) {
  const listeners = {};
  return {
    method,
    url,
    headers,
    body,
    readable: false,
    on(ev, cb) {
      listeners[ev] = cb;
      return this;
    },
  };
}
function fakeRes() {
  const res = {
    statusCode: 0,
    headers: {},
    body: '',
    headersSent: false,
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    end(chunk) {
      this.body = chunk || '';
      this.headersSent = true;
    },
  };
  return res;
}
const json = res => {
  try {
    return JSON.parse(res.body);
  } catch {
    return {};
  }
};

// ==================== 1. Enkripsi ====================

test('store: enkripsi & dekripsi round-trip', async () => {
  const dir = tmpdir();
  const cwd = process.cwd();
  process.chdir(dir);
  process.env.DISCORD_TOKEN = 'token-uji-123';
  delete process.env.DATA_KEY;
  delete process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_REPOSITORY;

  try {
    const { Store } = require(path.join(ROOT, 'src/utils/store.js'));
    const s = new Store('data/x.json', { users: {} });
    s.data.users.abc = { coins: 42 };
    await s.flush(true);

    const raw = fs.readFileSync(path.join(dir, 'data/x.json'), 'utf8');
    const env = JSON.parse(raw);
    assert.strictEqual(env.enc, 'v1', 'file harus berupa envelope terenkripsi');
    assert.ok(!raw.includes('abc'), 'isi asli nggak boleh kelihatan');
    assert.ok(env.kid && env.iv && env.tag && env.data, 'envelope lengkap');

    const s2 = new Store('data/x.json', { users: {} });
    await s2.load();
    assert.strictEqual(s2.data.users.abc.coins, 42, 'data kebaca balik');
  } finally {
    process.chdir(cwd);
  }
});

test('store: ciphertext diubah → dekripsi gagal & penyimpanan terkunci', async () => {
  const cwd = process.cwd();
  process.chdir(tmpdir());
  process.env.DISCORD_TOKEN = 'token-uji-123';
  delete process.env.DATA_KEY;
  try {
    const { Store } = require(path.join(ROOT, 'src/utils/store.js'));
    const s = new Store('data/y.json', { users: {} });
    s.data.users.a = { coins: 1 };
    await s.flush(true);

    const p = path.join(process.cwd(), 'data/y.json');
    const env = JSON.parse(fs.readFileSync(p, 'utf8'));
    const buf = Buffer.from(env.data, 'base64');
    buf[0] ^= 0xff; // rusak 1 byte
    env.data = buf.toString('base64');
    fs.writeFileSync(p, JSON.stringify(env));

    const s2 = new Store('data/y.json', { users: {} });
    await s2.load();
    assert.strictEqual(s2.blocked, true, 'harus terkunci, bukan diam-diam reset');
    s2.touch();
    await s2.flush();
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(p, 'utf8')), env, 'file nggak boleh ditimpa');
  } finally {
    process.chdir(cwd);
  }
});

test('store: envelope korup (iv/tag nggak valid) ditolak', async () => {
  const cwd = process.cwd();
  process.chdir(tmpdir());
  process.env.DISCORD_TOKEN = 'token-uji-123';
  delete process.env.DATA_KEY;
  try {
    const { Store } = require(path.join(ROOT, 'src/utils/store.js'));
    const s = new Store('data/z.json', { users: {} });
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync(
      'data/z.json',
      JSON.stringify({ enc: 'v1', kid: 'x', iv: Buffer.alloc(4).toString('base64'), tag: Buffer.alloc(16).toString('base64'), data: 'AAAA' })
    );
    await s.load();
    assert.strictEqual(s.blocked, true, 'envelope aneh = jangan dipaksa buka');
  } finally {
    process.chdir(cwd);
  }
});

test('store: tanpa kunci, DILARANG nulis plaintext ke repo publik', async () => {
  const cwd = process.cwd();
  const dir = tmpdir();
  process.chdir(dir);
  delete process.env.DISCORD_TOKEN;
  delete process.env.DATA_KEY;
  process.env.GITHUB_TOKEN = 'ghs_palsu';
  process.env.GITHUB_REPOSITORY = 'zomop/Zomai';
  const origFetch = global.fetch;
  global.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
  try {
    const { Store } = require(path.join(ROOT, 'src/utils/store.js'));
    const s = new Store('data/plain.json', { users: {} });
    s.data.users.a = { coins: 999 };
    s.touch();
    await s.flush(true);
    assert.strictEqual(fs.existsSync(path.join(dir, 'data/plain.json')), false, 'nggak boleh ada file plaintext');
    assert.strictEqual(s.blocked, true, 'store harus terkunci');
  } finally {
    global.fetch = origFetch;
    process.chdir(cwd);
  }
});

// ==================== 2. github-channels ====================

test('github-channels: tersimpan terenkripsi + migrasi format lama', async () => {
  const cwd = process.cwd();
  const dir = tmpdir();
  process.chdir(dir);
  process.env.DISCORD_TOKEN = 'token-uji-123';
  delete process.env.DATA_KEY;
  delete process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_REPOSITORY;
  try {
    // format lama (plaintext level atas)
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync('data/github-channels.json', JSON.stringify({ '1447164217978261628': { channelId: '999', repo: 'a/b' } }));

    const mod = path.join(ROOT, 'src/utils/github-channels.js');
    delete require.cache[require.resolve(mod)];
    const ch = require(mod);
    await ch.ready();

    assert.strictEqual(ch.getChannel('1447164217978261628').channelId, '999', 'format lama kebaca');

    await ch.setChannel('111222333444555666', '123', 'zomop/Zomai');
    const raw = fs.readFileSync('data/github-channels.json', 'utf8');
    const env = JSON.parse(raw);
    assert.strictEqual(env.enc, 'v1', 'file harus terenkripsi setelah ditulis');
    assert.ok(!raw.includes('111222333444555666'), 'ID server nggak boleh plaintext');

    await ch.removeChannel('111222333444555666');
    assert.strictEqual(ch.getChannel('111222333444555666'), null, 'hapus jalan');
  } finally {
    process.chdir(cwd);
  }
});

// ==================== 3. API: channels / app-info / setup ====================

const SECRET = 'secret-uji-panjang-32-karakter-abc';
process.env.SETUP_SECRET = SECRET;
process.env.CLIENT_ID = '1573709992291475497';
process.env.DISCORD_TOKEN = 'token-uji-123';

function loadApi(file) {
  const p = path.join(ROOT, 'api', file);
  delete require.cache[require.resolve(p)];
  return require(p);
}

test('api/channels: 405 buat method aneh, 401 tanpa secret, 200 dengan secret', async () => {
  const handler = loadApi('channels.js');
  const origFetch = global.fetch;
  global.fetch = async url => {
    if (String(url).includes('/users/@me/guilds')) return { ok: true, json: async () => [{ id: '1', name: 'G' }] };
    if (String(url).includes('/guilds/1/channels')) return { ok: true, json: async () => [{ id: '2', name: 'staff-log', type: 0 }] };
    return { ok: false, json: async () => ({}) };
  };
  try {
    let res = fakeRes();
    await handler(fakeReq({ method: 'DELETE' }), res);
    assert.strictEqual(res.statusCode, 405);

    res = fakeRes();
    await handler(fakeReq({ method: 'GET', url: '/api/channels' }), res);
    assert.strictEqual(res.statusCode, 401, 'tanpa secret harus 401');
    assert.strictEqual(json(res).error, 'Unauthorized');

    res = fakeRes();
    await handler(fakeReq({ method: 'GET', url: `/api/channels?secret=${SECRET}` }), res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(json(res).auto_channel.channel, 'staff-log');
    assert.strictEqual(res.headers['referrer-policy'], 'no-referrer', 'secret di query → jangan bocor lewat referer');
  } finally {
    global.fetch = origFetch;
  }
});

test('api/app-info: secret salah 8x → 429 lockout per IP', async () => {
  const handler = loadApi('app-info.js');
  const ip = '203.0.113.' + crypto.randomInt(1, 250);
  let last = 0;
  for (let i = 0; i < 8; i++) {
    const res = fakeRes();
    await handler(fakeReq({ url: '/api/app-info?secret=salah', headers: { 'x-forwarded-for': ip } }), res);
    last = res.statusCode;
    assert.strictEqual(res.statusCode, 401, `percobaan ${i + 1} harus 401`);
  }
  assert.strictEqual(last, 401);
  const res = fakeRes();
  await handler(fakeReq({ url: '/api/app-info?secret=salah', headers: { 'x-forwarded-for': ip } }), res);
  assert.strictEqual(res.statusCode, 429, 'percobaan ke-9 harus 429');
});

test('api/setup: 405 + secret salah ditolak', async () => {
  const handler = loadApi('setup.js');
  let res = fakeRes();
  await handler(fakeReq({ method: 'PUT', url: '/api/setup' }), res);
  assert.strictEqual(res.statusCode, 405);

  // secret "contoh" (nilai lama yang dulu nongkrong di .env.example) harus ditolak
  const contohLama = ['zomai', String(2026)].join('');
  res = fakeRes();
  await handler(fakeReq({ url: `/api/setup?secret=${contohLama}`, headers: { 'x-forwarded-for': '198.51.100.9' } }), res);
  assert.strictEqual(res.statusCode, 401, 'nilai secret contoh lama harus ditolak');
  assert.strictEqual(json(res).error, 'Unauthorized', 'body error jangan bocorin detail');
});

test('api/setup: secret benar tidak membocorkan pesan error internal', async () => {
  const handler = loadApi('setup.js');
  const origFetch = global.fetch;
  global.fetch = async () => ({ ok: false, status: 400, json: async () => ({ message: 'boom-internal-detail' }) });
  try {
    const res = fakeRes();
    await handler(fakeReq({ url: `/api/setup?secret=${SECRET}`, headers: { 'x-forwarded-for': '198.51.100.10' } }), res);
    assert.strictEqual(res.statusCode, 500);
    assert.ok(!res.body.includes('boom-internal-detail'), 'detail internal nggak boleh keluar');
  } finally {
    global.fetch = origFetch;
  }
});

// ==================== 4. Interactions: anti-replay ====================

test('api/interactions: signature sah tapi timestamp kedaluwarsa → 401 Stale request', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  process.env.DISCORD_PUBLIC_KEY = rawPub.toString('hex');

  const handler = loadApi('interactions.js');
  const body = JSON.stringify({ type: 1 });
  const oldTs = String(Math.floor(Date.now() / 1000) - 3600); // 1 jam lalu
  const sig = crypto.sign(null, Buffer.from(oldTs + body), privateKey).toString('hex');

  const res = fakeRes();
  await handler(
    fakeReq({ method: 'POST', url: '/api/interactions', body, headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': oldTs } }),
    res
  );
  assert.strictEqual(res.statusCode, 401);
  assert.strictEqual(json(res).error, 'Stale request');
});

test('api/interactions: signature sah & fresh → PONG', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  process.env.DISCORD_PUBLIC_KEY = rawPub.toString('hex');

  const handler = loadApi('interactions.js');
  const body = JSON.stringify({ type: 1 });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.sign(null, Buffer.from(ts + body), privateKey).toString('hex');

  const res = fakeRes();
  await handler(
    fakeReq({ method: 'POST', url: '/api/interactions', body, headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': ts } }),
    res
  );
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(json(res).type, 1, 'harus PONG');
});

test('api/interactions: signature salah → 401', async () => {
  const { publicKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  process.env.DISCORD_PUBLIC_KEY = rawPub.toString('hex');
  const { privateKey: otherKey } = crypto.generateKeyPairSync('ed25519');

  const handler = loadApi('interactions.js');
  const body = JSON.stringify({ type: 1 });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.sign(null, Buffer.from(ts + body), otherKey).toString('hex');

  const res = fakeRes();
  await handler(
    fakeReq({ method: 'POST', url: '/api/interactions', body, headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': ts } }),
    res
  );
  assert.strictEqual(res.statusCode, 401);
});
