/**
 * 🧠 Mode AI — nyambung ke model bahasa lewat API yang kompatibel OpenAI.
 *
 * Kenapa dibuat: bot-nya bisa "ngobrol beneran" tanpa nebak-nebak kalimat.
 *
 * Semua pengaturan lewat environment (nggak ada key yang ditulis di kode):
 *   AI_API_KEY     (wajib)  kunci API-nya
 *   AI_BASE_URL    (opsional) default https://api.abliteration.ai/v1
 *                  (kompatibel OpenAI — bisa diganti OpenRouter/Gemini/Ollama)
 *   AI_MODEL       (opsional) default abliterated-model
 *   AI_MODE        (opsional) off | owner | all   → default owner
 *   AI_CHANNELS    (opsional) channel yang dibalas otomatis, pisah koma
 *   AI_MAX_TOKENS  (opsional) default 600
 *   AI_REASONING   (opsional) none | low | medium | high  → default none
 *                  (model abliterated-model dukung 'none' → balasan lebih cepat)
 *   AI_SYSTEM      (opsional) ganti instruksi dasar
 *
 * Catatan keamanan: key cuma dipakai di server (GitHub Actions/lokal), nggak
 * pernah dikirim ke Discord. Kalau key nggak diset, semua fungsi di sini mati
 * dengan sopan (nggak error, cuma bilang belum aktif).
 */
'use strict';

const BASE = () => (process.env.AI_BASE_URL || 'https://api.abliteration.ai/v1').replace(/\/+$/, '');
const KEY = () => String(process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
const MODEL = () => String(process.env.AI_MODEL || 'abliterated-model').trim();
const MODE = () => {
  const m = String(process.env.AI_MODE || 'owner').toLowerCase();
  return ['off', 'owner', 'all'].includes(m) ? m : 'owner';
};

const SYSTEM_DEFAULT = [
  'Kamu Zomai, bot Discord milik Andre (founder DevBig Studios).',
  'Jawab pakai bahasa Indonesia santai (gw/lo boleh), ringkas, langsung ke inti.',
  'Maksimal sekitar 120 kata kecuali diminta lebih detail.',
  'Jangan pakai tabel markdown. Emoji secukupnya.',
  'Kalau nggak tahu atau butuh data yang nggak kamu punya, bilang terus terang.',
].join(' ');

const riwayat = new Map(); // userId → [{role, content}]
const MAX_RIWAYAT = 10;

function aktif() {
  return Boolean(KEY()) && MODE() !== 'off';
}

function model() {
  return MODEL();
}

function cocokChannel(channel) {
  if (!channel) return false;
  const raw = String(process.env.AI_CHANNELS || '').trim();
  if (!raw) return false;
  const nama = String(channel.name || '').toLowerCase();
  return raw
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)
    .some(n => nama === n || nama.includes(n));
}

function reset(userId) {
  riwayat.delete(String(userId || ''));
}

/**
 * Tanya model. Selalu balikin objek, nggak pernah throw.
 * @returns {Promise<{ok:boolean, teks?:string, model?:string, sisa?:number, error?:string}>}
 */
async function chat(userId, pesan, { sistem } = {}) {
  if (!KEY()) return { ok: false, error: 'AI_API_KEY belum diset' };
  if (MODE() === 'off') return { ok: false, error: 'mode AI sedang dimatikan (AI_MODE=off)' };
  const teks = String(pesan || '').trim();
  if (!teks) return { ok: false, error: 'pertanyaannya kosong' };
  if (teks.length > 2000) return { ok: false, error: 'pesannya kepanjangan (maks 2000 karakter)' };

  const id = String(userId || 'anon');
  const lama = riwayat.get(id) || [];
  const pesanBaru = [...lama, { role: 'user', content: teks }].slice(-MAX_RIWAYAT);

  const body = {
    model: MODEL(),
    messages: [
      { role: 'system', content: sistem || process.env.AI_SYSTEM || SYSTEM_DEFAULT },
      ...pesanBaru,
    ],
    temperature: 0.8,
    max_tokens: Math.min(2000, Math.max(64, Number(process.env.AI_MAX_TOKENS) || 600)),
    reasoning_effort: String(process.env.AI_REASONING || 'none').toLowerCase(),
  };

  const kirim = async payload => {
    const res = await fetch(`${BASE()}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${KEY()}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(45000),
    });
    const data = await res.json().catch(() => null);
    return { res, data };
  };

  try {
    let { res, data } = await kirim(body);

    // Provider kadang nolak parameter opsional yang nggak dikenal
    // (reasoning_effort / temperature / max_tokens). Buang, coba sekali lagi.
    if (res.status === 400) {
      const alasan = String(data?.error?.message || data?.error || '');
      let berubah = false;
      if (/reasoning/i.test(alasan) && 'reasoning_effort' in body) {
        delete body.reasoning_effort;
        berubah = true;
      }
      if (/max_tokens/i.test(alasan) && 'max_tokens' in body) {
        delete body.max_tokens;
        berubah = true;
      }
      if (/temperature/i.test(alasan) && 'temperature' in body) {
        delete body.temperature;
        berubah = true;
      }
      if (berubah) console.warn('[ai] parameter ditolak provider, coba ulang tanpa:', alasan.slice(0, 120));
      if (berubah) ({ res, data } = await kirim(body));
    }

    if (!res.ok) {
      const pesanError = data?.error?.message || data?.error || `HTTP ${res.status}`;
      console.warn('[ai] gagal:', res.status, String(pesanError).slice(0, 200));
      const hint = res.status === 401 ? ' (key salah/kedaluwarsa — pastikan nilainya utuh, biasanya diawali `ak_`)' : '';
      return { ok: false, error: `${pesanError}${hint}` };
    }

    const pilihan = data?.choices?.[0]?.message || {};
    const jawaban = String(pilihan.content || '').trim() || String(pilihan.reasoning_content || '').trim();
    if (!jawaban) return { ok: false, error: 'model nggak ngasih jawaban (mungkin kepotong limit token)' };

    riwayat.set(id, [...pesanBaru, { role: 'assistant', content: jawaban }].slice(-MAX_RIWAYAT));
    return { ok: true, teks: jawaban, model: MODEL(), sisa: (riwayat.get(id) || []).length };
  } catch (e) {
    const sebab = e?.name === 'TimeoutError' ? 'kelamaan nunggu jawaban (timeout)' : e.message;
    console.warn('[ai] error:', sebab);
    return { ok: false, error: sebab };
  }
}

module.exports = { aktif, mode: MODE, chat, reset, model, cocokChannel, MAX_RIWAYAT };
