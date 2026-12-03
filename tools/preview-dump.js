#!/usr/bin/env node
/**
 * Ambil output asli `zomai preview` tanpa Discord: jalanin command-nya pakai
 * interaction palsu, lalu tulis semua embed ke /tmp/preview.json.
 *
 * Dipakai bareng tools/mock-embed.py buat bikin gambar review.
 *   node tools/preview-dump.js && PYTHONPATH=/tmp/pil python3 tools/mock-embed.py
 */
'use strict';

process.env.DISCORD_TOKEN = process.env.DISCORD_TOKEN || 'token-uji-lokal';

const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');

const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);

const FOUNDER = '1378952029640065045';
const USER = { id: FOUNDER, username: 'Andre', bot: false, displayAvatarURL: () => '' };
const files = fs.readdirSync('assets/icons').filter(f => f.endsWith('.png') && f !== 'preview.png');
const names = files.map(f => f.replace('.png', ''));
const idOf = {};
names.forEach((n, i) => (idOf['900000000000000' + String(i).padStart(3, '0')] = n));

const realFetch = global.fetch;
global.fetch = async (url, opt) => {
  if (String(url).endsWith('/emojis') && (!opt || opt.method !== 'POST')) {
    return { ok: true, json: async () => ({ items: names.map((n, i) => ({ name: 'z_i_' + n, id: '900000000000000' + String(i).padStart(3, '0') })) }) };
  }
  if (opt && opt.method === 'POST') return { ok: true, json: async () => ({ id: '9' }) };
  return realFetch ? realFetch(url, opt) : { ok: false, status: 404, json: async () => ({}) };
};

const client = {
  commands: new Collection(),
  application: { owner: { id: FOUNDER }, id: process.env.CLIENT_ID || '1573709992291475497' },
  users: { cache: new Map([[FOUNDER, USER]]), fetch: async () => USER },
  guilds: { cache: { size: 1, get: () => null } },
  ws: { ping: 42 },
  uptime: 0,
};

for (const f of fs.readdirSync('src/commands')) {
  const cmd = require(path.join(ROOT, 'src', 'commands', f));
  if (cmd && cmd.data) (Array.isArray(cmd.data) ? cmd.data : [cmd.data]).forEach(b => client.commands.set(b.name, cmd));
}

const sent = [];
const interaction = {
  commandName: 'owner',
  user: USER,
  member: { id: FOUNDER, permissions: { has: () => true } },
  guild: { id: 'guild-uji', members: { me: { id: 'bot', permissions: { has: () => true } }, fetch: async () => ({ roles: { cache: { find: () => null } } }) } },
  client,
  channel: { id: 'chan', send: async p => (sent.push(p), { delete: async () => {} }) },
  createdTimestamp: Date.now(),
  options: { getString: k => (k === 'aksi' ? 'preview' : null), getUser: () => null, getInteger: () => null, getChannel: () => null },
  reply: async p => (sent.push(p), { delete: async () => {} }),
  deferReply: async () => {},
  editReply: async () => {},
};

(async () => {
  await require(path.join(ROOT, 'src', 'utils', 'economy')).init();
  await client.commands.get('owner').execute(interaction);
  const payload = sent[sent.length - 1] || {};
  const embeds = (payload.embeds || []).map(e => (e && e.data ? e.data : e));
  const out = process.env.OUT || '/tmp/preview.json';
  fs.writeFileSync(out, JSON.stringify({ emojis: idOf, embeds }, null, 1));
  console.log('dump →', out, '|', embeds.length, 'embed');
  process.exit(0);
})();
