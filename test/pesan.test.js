/**
 * Regression test jalur PESAN BIASA (tanpa slash).
 *
 * Kenapa ada: pernah kejadian `const [rawName, ...args]` di-reassign, jadi
 * SETIAP command teks mati total tanpa balasan (throw-nya cuma nyampe
 * unhandledRejection). Test ini mastiin setidaknya ada balasan, bukan diam.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { Collection } = require('discord.js');

const ROOT = path.join(__dirname, '..');
const messageCreate = require(path.join(ROOT, 'src/events/messageCreate.js'));

let urutan = 0;

function buatClient() {
  const client = {
    commands: new Collection(),
    users: {
      fetch: async id => ({
        id,
        username: 'tester',
        displayName: 'Tester',
        tag: 'tester#0001',
        bot: false,
        createdAt: new Date('2020-01-01T00:00:00Z'),
        flags: { toArray: () => [] },
        displayAvatarURL: () => null,
        bannerURL: () => null,
        fetch: async () => null,
      }),
    },
    ws: { ping: 42 },
    guilds: { cache: new Map() },
    application: { emojis: { cache: new Map() } },
  };

  const dir = path.join(ROOT, 'src/commands');
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.js')) continue;
    const mod = require(path.join(dir, file));
    if (!mod.data) continue;
    const arr = Array.isArray(mod.data) ? mod.data : [mod.data];
    for (const b of arr) client.commands.set(b.name, mod);
  }
  return client;
}

function buatPesan(client, content) {
  const keluar = [];
  // id unik per pesan biar nggak kena ratelimit antar test
  const id = String(100000000000000000n + BigInt(++urutan));
  const pesan = {
    author: { id, bot: false, username: 'tester' },
    content,
    guild: null,
    member: null,
    client,
    createdTimestamp: Date.now(),
    mentions: { channels: { first: () => null } },
    channel: {
      sendTyping: async () => {},
      send: async p => {
        keluar.push(p);
        return { ...(typeof p === 'object' ? p : {}), delete: async () => {} };
      },
    },
    reply: async p => {
      keluar.push(p);
      return { edit: async q => q, delete: async () => {} };
    },
  };
  return { pesan, keluar };
}

const adaIsi = keluar => keluar.some(p => p && (p.embeds?.length || p.content || p.files?.length));

test('command teks: "daily" dibalas (dulu mati total)', async () => {
  const client = buatClient();
  const { pesan, keluar } = buatPesan(client, 'daily');
  await messageCreate.execute(pesan, client);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(adaIsi(keluar), 'harus ada balasan buat "daily"');
});

test('command teks: pakai prefix titik ".help" dibalas', async () => {
  const client = buatClient();
  const { pesan, keluar } = buatPesan(client, '.help');
  await messageCreate.execute(pesan, client);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(adaIsi(keluar), 'harus ada balasan buat ".help"');
});

test('"zomai hd" nyambung ke command hd (bukan error aksi owner)', async () => {
  const client = buatClient();
  const target = messageCreate.__alihkanZomai(client, 'owner', client.commands.get('owner'), ['hd']);
  assert.strictEqual(target.name, 'hd');
  assert.strictEqual(target.command, client.commands.get('hd'));

  const asli = global.fetch;
  global.fetch = async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) });
  try {
    const { pesan, keluar } = buatPesan(client, 'zomai hd');
    await messageCreate.execute(pesan, client);
    await new Promise(r => setTimeout(r, 400));
    const kirim = keluar.find(p => p && p.files?.length);
    assert.ok(kirim, 'hd harus ngirim gambar');
  } finally {
    global.fetch = asli;
  }
});

test('aksi owner tetap ke owner: "zomai say hai"', async () => {
  const client = buatClient();
  const hasil = messageCreate.__alihkanZomai(client, 'owner', client.commands.get('owner'), ['say', 'hai']);
  assert.strictEqual(hasil.name, 'owner');
  assert.deepStrictEqual(hasil.args, ['say', 'hai']);
});

test('command nggak dikenal pakai prefix → dikasih hint, bukan diam', async () => {
  const client = buatClient();
  const { pesan, keluar } = buatPesan(client, '.zzzngawur');
  await messageCreate.execute(pesan, client);
  await new Promise(r => setTimeout(r, 60));
  assert.ok(adaIsi(keluar), 'harus ada hint command nggak ada');
});

test('slash sync: daftar command kebaca & owner nggak ikut', () => {
  const slashSync = require(path.join(ROOT, 'src/utils/slashSync.js'));
  const daftar = slashSync.daftarSlash();
  const nama = daftar.map(c => c.name);
  assert.ok(nama.includes('hd'), 'hd harus terdaftar sebagai slash');
  assert.ok(nama.includes('ai'), 'ai harus terdaftar sebagai slash');
  assert.ok(!nama.includes('owner'), 'owner tetap hidden');
  assert.strictEqual(new Set(nama).size, nama.length, 'nggak boleh ada nama dobel');
});
