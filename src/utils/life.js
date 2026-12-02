/**
 * 🌱 Game kehidupan: mancing, nambang, nebang, kebun, ngemis, maling.
 *
 * Semua hasil masuk ke inventory → dijual pakai `sell`.
 * Alat (pancingan/beliung/kapak) bisa di-upgrade pakai `shop` → hasil lebih gede
 * dan peluang barang langka naik.
 */
'use strict';

const MAX_TOOL = 5;

const FISH = [
  { id: 'lele', name: '🐟 Lele', value: 45, chance: 30 },
  { id: 'mujair', name: '🐠 Mujair', value: 65, chance: 26 },
  { id: 'kakap', name: '🐡 Kakap', value: 95, chance: 20 },
  { id: 'salmon', name: '🍣 Salmon', value: 160, chance: 14 },
  { id: 'hiu', name: '🦈 Hiu Kecil', value: 340, chance: 7 },
  { id: 'paus', name: '🐋 Paus Naga', value: 950, chance: 3 },
];

const ORE = [
  { id: 'batu', name: '🪨 Batu', value: 40, chance: 30 },
  { id: 'tembaga', name: '🟤 Tembaga', value: 85, chance: 25 },
  { id: 'besi', name: '⚙️ Besi', value: 140, chance: 20 },
  { id: 'emas', name: '🪙 Emas', value: 280, chance: 14 },
  { id: 'berlian', name: '💎 Berlian', value: 640, chance: 9 },
  { id: 'mitos', name: '🌌 Bijih Mitos', value: 1600, chance: 2 },
];

const WOOD = [
  { id: 'kayu', name: '🪵 Kayu', value: 35, chance: 32 },
  { id: 'jati', name: '🌳 Jati', value: 90, chance: 26 },
  { id: 'mahoni', name: '🪚 Mahoni', value: 170, chance: 20 },
  { id: 'eboni', name: '🌑 Eboni', value: 400, chance: 15 },
  { id: 'kayu_mitos', name: '✨ Kayu Mitos', value: 1300, chance: 7 },
];

// ---------------------------------------------------------------------------
// 🔒 ITEM DEV — cuma bisa didapet founder/developer bot (drop rate 12%).
// Harga jual sengaja tinggi: ini "trophy" buat orang yang bikin botnya.
// ---------------------------------------------------------------------------
const DEV_FISH = [
  { id: 'dev_naga', name: '🐉 Naga Zomai', value: 6000, chance: 40, devOnly: true },
  { id: 'dev_ikan_kosmik', name: '🌌 Ikan Kosmik', value: 3500, chance: 60, devOnly: true },
];

const DEV_ORE = [
  { id: 'dev_intan', name: '🔷 Intan Dev', value: 9000, chance: 55, devOnly: true },
  { id: 'dev_kristal', name: '💠 Kristal Inti', value: 5000, chance: 45, devOnly: true },
];

const DEV_WOOD = [
  { id: 'dev_akar', name: '🌿 Akar Dunia', value: 8000, chance: 50, devOnly: true },
  { id: 'dev_kayu_void', name: '🪵 Kayu Void', value: 4200, chance: 50, devOnly: true },
];

const CROPS = {
  padi: { name: '🌾 Padi', seed: 40, minutes: 3, reward: 160 },
  jagung: { name: '🌽 Jagung', seed: 90, minutes: 5, reward: 340 },
  cabai: { name: '🌶️ Cabai', seed: 160, minutes: 8, reward: 620 },
  labu: { name: '🎃 Labu', seed: 320, minutes: 12, reward: 1300 },
  bunga_dev: { name: '🌻 Bunga Developer', seed: 2500, minutes: 15, reward: 18000, devOnly: true },
};

const TOOLS = {
  rod: { label: '🎣 Pancingan', desc: 'naikin hasil mancing' },
  pick: { label: '⛏️ Beliung', desc: 'naikin hasil nambang' },
  axe: { label: '🪓 Kapak', desc: 'naikin hasil nebang' },
};

/** Harga upgrade dari level n → n+1 */
const UPGRADE_PRICE = { 1: 1500, 2: 4500, 3: 11000, 4: 24000, 5: 0 };

const DEV_ALL = [...DEV_FISH, ...DEV_ORE, ...DEV_WOOD];
const ALL = [...FISH, ...ORE, ...WOOD, ...DEV_ALL];
const DEV_TABLE = { fish: DEV_FISH, mine: DEV_ORE, chop: DEV_WOOD };
const DEV_DROP = 0.12; // 12% tiap mancing/nambang/tebang (khusus founder)
const itemById = id => ALL.find(x => x.id === String(id || '').toLowerCase()) || null;

const toolLevel = (user, tool) => Math.min(MAX_TOOL, Number(user?.tools?.[tool] || 1));
const valueMultiplier = level => 1 + 0.2 * (level - 1); // 1.0 → 1.8
const rareBoost = level => 1 + 0.12 * (level - 1); // 1.0 → 1.48

/** Roll barang dari tabel (2 barang terakhir dianggap langka → diboost alat bagus) */
function roll(table, level = 1) {
  const boosted = table.map((item, idx) => ({
    ...item,
    weight: item.chance * (idx >= table.length - 2 ? rareBoost(level) : 1),
  }));
  const total = boosted.reduce((a, b) => a + b.weight, 0);
  let r = Math.random() * total;
  for (const item of boosted) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return boosted[0];
}

/** Tambah 1 item ke tas */
function addItem(user, item, qty = 1) {
  if (!user.items) user.items = {};
  user.items[item.id] = (user.items[item.id] || 0) + qty;
  return user.items[item.id];
}

/** Total nilai tas (dipakai `inv` & `sell all`) */
function bagValue(user) {
  let total = 0;
  for (const [id, qty] of Object.entries(user.items || {})) {
    const item = itemById(id);
    if (item) total += item.value * qty;
  }
  return total;
}

function bagList(user) {
  return Object.entries(user.items || {})
    .map(([id, qty]) => ({ id, qty, item: itemById(id) }))
    .filter(x => x.item && x.qty > 0)
    .sort((a, b) => b.item.value * b.qty - a.item.value * a.qty);
}

function upgradePrice(tool) {
  return UPGRADE_PRICE[tool] || 0;
}

/** Waktu panen */
function farmReady(user) {
  const f = user?.farm;
  if (!f) return { planted: false };
  const crop = CROPS[f.crop];
  if (!crop) return { planted: false };
  const done = (f.plantedAt || 0) + crop.minutes * 60_000;
  return {
    planted: true,
    crop,
    cropKey: f.crop,
    ready: Date.now() >= done,
    leftMs: Math.max(0, done - Date.now()),
  };
}

const fmtLeft = ms => {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m ? `${m} menit ${sec} detik` : `${sec} detik`;
};

/** Ambil isi objek cuma kalau key-nya beneran ada (cegah `__proto__` / `constructor`). */
const own = (obj, key) => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : null);

/** Roll 1 item DEV sesuai jenis aktivitas (fish / mine / chop). */
const rollDev = kind => roll(DEV_TABLE[kind] || DEV_FISH, 1);

/** Item ini khusus dev? */
const isDevItem = id => {
  const it = itemById(id);
  return Boolean(it && it.devOnly);
};

/** Berapa banyak item DEV yang lagi dipegang user. */
const devCount = user =>
  Object.entries(user?.items || {}).reduce((n, [id, qty]) => (isDevItem(id) ? n + qty : n), 0);

const cropById = key => own(CROPS, String(key || '').toLowerCase());
const toolById = key => own(TOOLS, String(key || '').toLowerCase());

module.exports = {
  own,
  DEV_ALL,
  DEV_DROP,
  DEV_TABLE,
  rollDev,
  isDevItem,
  devCount,
  cropById,
  toolById,
  FISH,
  ORE,
  WOOD,
  CROPS,
  TOOLS,
  ALL,
  MAX_TOOL,
  UPGRADE_PRICE,
  itemById,
  toolLevel,
  valueMultiplier,
  rareBoost,
  roll,
  addItem,
  bagValue,
  bagList,
  upgradePrice,
  farmReady,
  fmtLeft,
};
