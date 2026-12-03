/**
 * Store JSON sederhana yang BISA AWET walau bot jalan di GitHub Actions
 * (filesystem runner di-reset tiap sesi).
 *
 * - Kalau ada GITHUB_TOKEN + GITHUB_REPOSITORY → simpan ke file di repo via GitHub API.
 * - Kalau tidak (jalan di laptop/VPS) → simpan ke file lokal biasa.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const API = 'https://api.github.com';

/**
 * Data ekonomi itu isinya ID Discord + saldo semua member, dan repo ini publik.
 * Jadi file data dienkripsi (AES-256-GCM) pakai kunci turunan dari DISCORD_TOKEN —
 * token itu udah ada di Actions sebagai secret, jadi nggak perlu secret baru.
 * Nggak ada kunci (dev lokal): plaintext boleh, TAPI tulisan plaintext ke repo remote
 * atau menimpa file yang tadinya terenkripsi selalu DITOLAK (biar data nggak bocor/rusak).
 */
const SALT = 'zomai-store-v1';

/**
 * Kunci enkripsi.
 *  - Prioritas: `DATA_KEY` (secret khusus data, bisa dirotasi tanpa ganti token bot).
 *  - Cadangan: DISCORD_TOKEN (biar data lama tetap kebaca — kunci turunannya SAMA).
 * Catatan: ganti DATA_KEY = data lama nggak bisa dibuka. Rotasi = dekripsi pakai kunci lama, tulis ulang pakai kunci baru.
 */
function storageKey() {
  const explicit = String(process.env.DATA_KEY || '').trim();
  if (explicit) return crypto.scryptSync(explicit, SALT + ':data-key', 32);
  const tok = String(process.env.DISCORD_TOKEN || '').trim();
  if (!tok) return null;
  return crypto.scryptSync(tok, SALT, 32);
}

function encryptJson(obj) {
  const key = storageKey();
  if (!key) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  return JSON.stringify({
    enc: 'v1',
    kid: crypto.createHash('sha256').update(key).digest('hex').slice(0, 12),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: body.toString('base64'),
  });
}

/** Balikin objek, atau null kalau bukan format terenkripsi. Throw kalau gagal dekripsi. */
function decryptJson(parsed) {
  if (!parsed || parsed.enc !== 'v1') return null;
  const key = storageKey();
  if (!key) throw new Error('file data terenkripsi tapi kunci (DATA_KEY / DISCORD_TOKEN) nggak ada');
  const iv = Buffer.from(String(parsed.iv || ''), 'base64');
  const tag = Buffer.from(String(parsed.tag || ''), 'base64');
  // GCM: nonce 12 byte, tag 16 byte. Format aneh = jangan dipaksa buka.
  if (iv.length !== 12 || tag.length !== 16) throw new Error('envelope data korup (iv/tag nggak valid)');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const text = Buffer.concat([decipher.update(Buffer.from(parsed.data, 'base64')), decipher.final()]).toString('utf8');
  return JSON.parse(text);
}

class Store {
  /**
   * @param {string} filePath contoh: 'data/economy.json'
   * @param {object} defaults
   */
  constructor(filePath, defaults = {}) {
    this.filePath = filePath;
    this.defaults = defaults;
    this.data = structuredClone(defaults);
    this.sha = null;
    this.dirty = false;
    this.saving = false;
    this.token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
    this.repo = process.env.GITHUB_REPOSITORY || ''; // "owner/repo" otomatis di Actions
    this.branch = process.env.GITHUB_REF_NAME || 'main';

    this._timer = setInterval(() => this.flush().catch(() => {}), 5 * 60 * 1000);
    this._timer.unref?.();

    process.on('SIGTERM', () => { this.flush().finally(() => process.exit(0)); });
    process.on('SIGINT', () => { this.flush().finally(() => process.exit(0)); });
  }

  get remote() {
    return Boolean(this.token && this.repo);
  }

  async load() {
    if (this.remote) {
      try {
        const res = await fetch(`${API}/repos/${this.repo}/contents/${this.filePath}?ref=${this.branch}`, {
          headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'ZomaiBot/1.0' },
        });
        if (res.ok) {
          const body = await res.json();
          this.sha = body.sha;
          const text = Buffer.from(body.content, 'base64').toString('utf8');
          this.data = { ...structuredClone(this.defaults), ...this._parse(text) };
          console.log(`[store] dimuat dari GitHub (${this.filePath})`);
          this._maybeMigrate();
          return;
        }
        if (res.status !== 404) console.warn('[store] gagal ambil dari GitHub:', res.status);
      } catch (e) {
        console.warn('[store] load error:', e.message);
      }
    }

    try {
      const local = path.join(process.cwd(), this.filePath);
      if (fs.existsSync(local)) {
        this.data = { ...structuredClone(this.defaults), ...this._parse(fs.readFileSync(local, 'utf8')) };
        console.log(`[store] dimuat dari file lokal (${this.filePath})`);
        this._maybeMigrate();
      }
    } catch (e) {
      console.warn('[store] gagal baca file lokal:', e.message);
    }
  }

  /** File lama masih plaintext? tandai dirty biar timer berikutnya nulis versi terenkripsi. */
  _maybeMigrate() {
    if (this.encrypted === false && storageKey() && !this.blocked) {
      console.log('[store] data masih plaintext → akan dienkripsi otomatis');
      this.dirty = true;
    }
  }

  /** Parse isi file: plaintext JSON atau envelope terenkripsi. */
  _parse(text) {
    const parsed = JSON.parse(text);
    try {
      const dec = decryptJson(parsed);
      if (dec) {
        this.encrypted = true;
        return dec;
      }
    } catch (e) {
      // Kunci salah (token diganti?) → JANGAN timpa datanya.
      this.blocked = true;
      console.error('[store] GAGAL DEKRIPSI — penyimpanan dimatikan biar data nggak kehapus:', e.message);
      return structuredClone(this.defaults);
    }
    this.encrypted = false;
    return parsed;
  }

  /** Siapin isi file yang mau ditulis (terenkripsi kalau bisa). */
  _snapshot() {
    const enc = encryptJson(this.data);
    if (enc) {
      this.encrypted = true;
      return enc;
    }
    // Nggak ada kunci enkripsi.
    // Repo ini publik → JANGAN pernah nulis plaintext ke remote / nimpa file yang tadinya terenkripsi.
    if (this.remote || this.encrypted === true) {
      this.blocked = true;
      throw new Error('ditolak: nulis data plaintext ke repo publik (kunci enkripsi belum diset)');
    }
    // Dev lokal tanpa token: plaintext boleh (file cuma di laptop).
    return JSON.stringify(this.data, null, 2);
  }

  touch() {
    this.dirty = true;
  }

  async refreshSha() {
    try {
      const res = await fetch(`${API}/repos/${this.repo}/contents/${this.filePath}?ref=${this.branch}`, {
        headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'ZomaiBot/1.0' },
      });
      if (res.ok) {
        const body = await res.json();
        this.sha = body.sha;
      }
    } catch {}
  }

  async flush(force = false) {
    if (this.blocked) {
      console.error('[store] skip flush: data terkunci (dekripsi gagal).');
      return;
    }
    if (!this.dirty && !force) return;
    if (this.saving) return;
    this.saving = true;
    let snapshot;
    try {
      snapshot = this._snapshot();
    } catch (e) {
      this.saving = false;
      console.error('[store] flush dibatalkan:', e.message);
      return;
    }
    try {
      if (this.remote) {
        const res = await fetch(`${API}/repos/${this.repo}/contents/${this.filePath}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${this.token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'ZomaiBot/1.0',
          },
          body: JSON.stringify({
            message: `chore(data): update ${path.basename(this.filePath)} [skip ci]`,
            content: Buffer.from(snapshot).toString('base64'),
            branch: this.branch,
            ...(this.sha ? { sha: this.sha } : {}),
          }),
        });
        if (res.ok) {
          const body = await res.json();
          this.sha = body.content?.sha || this.sha;
          this.dirty = false;
        } else if (res.status === 409 || res.status === 422) {
          // sha sudah berubah (misal ada commit lain) → ambil ulang lalu coba lagi sekali
          console.warn('[store] konflik versi, ambil ulang sha...');
          await this.refreshSha();
          this.saving = false;
          return this.flush(true);
        } else {
          console.warn('[store] flush gagal:', res.status, (await res.text().catch(() => '')).slice(0, 120));
        }
      } else {
        const local = path.join(process.cwd(), this.filePath);
        fs.mkdirSync(path.dirname(local), { recursive: true });
        fs.writeFileSync(local, snapshot);
        this.dirty = false;
      }
    } catch (e) {
      console.warn('[store] flush error:', e.message);
    } finally {
      this.saving = false;
    }
  }
}

module.exports = { Store };
