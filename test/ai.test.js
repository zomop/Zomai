/**
 * Test mode AI (tanpa beneran nembak internet — fetch dipalsukan).
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const ai = require(path.join(__dirname, '..', 'src/utils/ai.js'));

function setEnv(extra = {}) {
  process.env.AI_API_KEY = 'kunci-uji';
  process.env.AI_BASE_URL = 'https://contoh.test/v1';
  process.env.AI_MODEL = 'model-uji';
  process.env.AI_MODE = 'owner';
  process.env.AI_CHANNELS = 'ai,zomai-ai';
  Object.assign(process.env, extra);
}

const balasan = teks => ({
  ok: true,
  status: 200,
  json: async () => ({ choices: [{ message: { role: 'assistant', content: teks } }] }),
});

test('belum ada key → dianggap mati, chat nggak nembak API', async () => {
  setEnv();
  delete process.env.AI_API_KEY;
  assert.strictEqual(ai.aktif(), false);
  const hasil = await ai.chat('u1', 'halo');
  assert.strictEqual(hasil.ok, false);
  assert.match(hasil.error, /AI_API_KEY/);
});

test('mode off → chat ditolak walau key ada', async () => {
  setEnv({ AI_MODE: 'off' });
  const hasil = await ai.chat('u2', 'halo');
  assert.strictEqual(hasil.ok, false);
  assert.match(hasil.error, /dimatikan/);
});

test('chat sukses: kirim model yang benar & balikin teks', async () => {
  setEnv();
  let dikirim = null;
  const asli = global.fetch;
  global.fetch = async (url, opt) => {
    dikirim = { url, body: JSON.parse(opt.body), auth: opt.headers.Authorization };
    return balasan('Halo juga!');
  };
  try {
    const hasil = await ai.chat('u3', 'halo');
    assert.strictEqual(hasil.ok, true);
    assert.strictEqual(hasil.teks, 'Halo juga!');
    assert.strictEqual(hasil.model, 'model-uji');
    assert.strictEqual(dikirim.url, 'https://contoh.test/v1/chat/completions');
    assert.strictEqual(dikirim.auth, 'Bearer kunci-uji');
    assert.strictEqual(dikirim.body.model, 'model-uji');
    assert.strictEqual(dikirim.body.messages[0].role, 'system');
    assert.strictEqual(dikirim.body.messages.at(-1).content, 'halo');
  } finally {
    global.fetch = asli;
  }
});

test('riwayat diinget & bisa di-reset', async () => {
  setEnv();
  const asli = global.fetch;
  const panjang = [];
  global.fetch = async (url, opt) => {
    panjang.push(JSON.parse(opt.body).messages.length);
    return balasan('oke');
  };
  try {
    ai.reset('u4');
    await ai.chat('u4', 'satu');
    await ai.chat('u4', 'dua');
    assert.ok(panjang[1] > panjang[0], 'pesan kedua harus bawa riwayat');
    ai.reset('u4');
    await ai.chat('u4', 'tiga');
    assert.strictEqual(panjang[2], 2, 'setelah reset tinggal system + 1 pesan');
  } finally {
    global.fetch = asli;
  }
});

test('API error → balikin pesan error, bukan crash', async () => {
  setEnv();
  const asli = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: { message: 'invalid api key' } }),
  });
  try {
    const hasil = await ai.chat('u5', 'halo');
    assert.strictEqual(hasil.ok, false);
    assert.match(hasil.error, /invalid api key/);
  } finally {
    global.fetch = asli;
  }
});

test('cocokChannel: nama channel dicocokkan, kosong = nggak pernah cocok', () => {
  setEnv();
  assert.strictEqual(ai.cocokChannel({ name: 'ai' }), true);
  assert.strictEqual(ai.cocokChannel({ name: 'zomai-ai' }), true);
  assert.strictEqual(ai.cocokChannel({ name: 'umum' }), false);
  process.env.AI_CHANNELS = '';
  assert.strictEqual(ai.cocokChannel({ name: 'ai' }), false);
});

test('provider nolak reasoning_effort → dibuang & dicoba ulang', async () => {
  setEnv();
  const asli = global.fetch;
  let panggilan = 0;
  let bodyKedua = null;
  global.fetch = async (url, opt) => {
    panggilan += 1;
    if (panggilan === 1) {
      return { ok: false, status: 400, json: async () => ({ error: { message: 'unknown parameter: reasoning_effort' } }) };
    }
    bodyKedua = JSON.parse(opt.body);
    return balasan('oke setelah retry');
  };
  try {
    ai.reset('u6');
    const hasil = await ai.chat('u6', 'halo');
    assert.strictEqual(hasil.ok, true);
    assert.strictEqual(hasil.teks, 'oke setelah retry');
    assert.strictEqual(panggilan, 2);
    assert.ok(!('reasoning_effort' in bodyKedua), 'parameter yang ditolak harus dibuang');
  } finally {
    global.fetch = asli;
  }
});

test('401 → pesan error nyebut soal key', async () => {
  setEnv();
  const asli = global.fetch;
  global.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid api key' } }) });
  try {
    const hasil = await ai.chat('u7', 'halo');
    assert.strictEqual(hasil.ok, false);
    assert.match(hasil.error, /ak_/);
  } finally {
    global.fetch = asli;
  }
});

test('jawaban kosong tapi ada reasoning_content → tetap dipakai', async () => {
  setEnv();
  const asli = global.fetch;
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: '', reasoning_content: 'hasil dari reasoning' } }] }),
  });
  try {
    const hasil = await ai.chat('u8', 'halo');
    assert.strictEqual(hasil.ok, true);
    assert.strictEqual(hasil.teks, 'hasil dari reasoning');
  } finally {
    global.fetch = asli;
  }
});
