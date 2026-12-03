<div align="center">

# 🤖 ZOMAI

### Bot Discord multifungsi yang **sudah jalan 24/7** — tinggal invite, langsung pakai.

Ekonomi & game, kartu profil bergambar, moderasi, notifikasi GitHub, dan panel admin
— semua lewat **chat biasa, tanpa perlu setup apa pun**.

[![Status](https://img.shields.io/badge/status-online%2024%2F7-57F287?style=flat-square)](#-live-status)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?style=flat-square&logo=discord&logoColor=white)](https://discord.js.org)
[![License](https://img.shields.io/badge/license-MIT-3DA639?style=flat-square)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/zomop/Zomai?style=flat-square)](https://github.com/zomop/Zomai/commits/main)

**[➕ Invite Zomai ke server kamu](https://discord.com/oauth2/authorize?client_id=1573709992291475497&permissions=8&scope=bot%20applications.commands)**
&nbsp;•&nbsp; **[Daftar command](#-kategori-command)** &nbsp;•&nbsp; ketik `help` di Discord

</div>

---

## 📌 Live status

| | |
|---|---|
| **Status bot** | 🟢 Online — gateway jalan terus lewat GitHub Actions |
| **Cara hidup 24/7** | Tiap job jalan maks 5 jam 45 menit, lalu **men-trigger dirinya sendiri**; watchdog tiap 15 menit jadi jaring pengaman |
| **Web / API** | Discord Interactions endpoint di Vercel (serverless) |
| **Penyimpanan** | JSON di repo, **terenkripsi AES-256-GCM** |
| **Aset gambar** | Banner & badge disajikan lewat CDN jsDelivr |
| **Bahasa** | Indonesia (command bisa dipakai di server mana pun) |

> **Zomai sudah di-hosting.** Kamu **tidak perlu** clone, install, atau deploy apa pun
> untuk memakai bot ini — cukup invite. Panduan self-host ada di [paling bawah](#-self-hosting-opsional),
> dipisah biar nggak ketuker sama cara pakai.

---

## 🧭 Apa itu Zomai?

Zomai adalah bot Discord yang dirancang untuk **server yang ramai tanpa perlu admin jago IT**:

- **Nol konfigurasi.** Invite → semua command langsung jalan. Nggak ada dashboard, nggak ada token yang harus ditempel.
- **Tanpa slash command wajib.** Ketik `daily`, `fish`, `profile` langsung di chat — atau tetap pakai `/daily` kalau lebih suka.
- **Semua balasan privat.** Slash = ephemeral; chat biasa = bot balas lalu pesan pemicunya dihapus otomatis.
- **Multi-server & DM.** Tiap server punya ekonomi sendiri; DM pun bisa (saldo terpisah).
- **Data pemain aman.** Saldo & ID Discord disimpan terenkripsi, bukan plaintext di repo publik.

---

## ✨ Fitur utama

| Kategori | Isi |
|---|---|
| 🎮 **Roblox** | Cek akun lengkap (avatar, join date, follower, status banned), pencarian user |
| 🐙 **GitHub** | Info user/repo, daftar PR terbuka, notifikasi otomatis ke channel server |
| 💰 **Ekonomi** | `daily` + streak, `work` + 7 pekerjaan, `hunt`, taruhan, transfer, leaderboard |
| 🌱 **Game kehidupan** | Mancing, nambang, nebang, kebun, ngemis, maling, tas, jual, upgrade alat |
| 🖼️ **Kartu profil** | Banner GIF animasi (8 preset + custom), level & XP bar, badge, peringkat |
| 🛡️ **Moderasi** | Kick, ban, timeout, clear, warn — dengan cek izin yang benar |
| 🎫 **Tiket & verifikasi** | Channel privat per tiket, role `Member` otomatis, `Verified` opt-in |
| 🔊 **Voice 24/7** | Bot nempel di VC, auto-rejoin kalau ke-disconnect |
| 🏗️ **Server builder** | `zomai build` → 30 role + 6 kategori + 23 channel + emoji + panel tiket |
| 🔒 **Owner panel** | Tersembunyi: nggak muncul di `help`, diam total buat yang bukan owner |

---

## 💬 Kategori command

### Ekonomi & progres

| Command | Fungsi |
|---|---|
| `daily` | Hadiah harian **500**, +150/hari streak (maks 2.000) |
| `work` | Kerja sesuai job — 90–450 koin, cooldown 45 menit |
| `job` | Lihat / ganti pekerjaan (7 pilihan: petani → streamer) |
| `hunt` | Berburu (20–800 koin), cooldown 30 detik |
| `balance` · `leaderboard` · `pay` | Saldo, papan peringkat, transfer koin |
| `slots` · `bet` · `rps` | Taruhan (RTP diatur biar ekonomi nggak bocor) |

### Game kehidupan

| Command | Cooldown | Hasil |
|---|---|---|
| `fish` | 30 detik | Lele 45 → Paus Naga 950 |
| `mine` | 45 detik | Batu 40 → Bijih Mitos 1.600 |
| `chop` | 40 detik | Kayu 35 → Kayu Mitos 1.300 |
| `farm` | 3–12 menit | Padi, jagung, cabai, labu |
| `beg` | 2,5 menit | 20–110 koin (12% malah diusir) |
| `rob` | 10 menit | 45% sukses, gagal denda 10% |
| `inv` · `sell` · `shop` | — | Tas, jual barang, upgrade alat (1.500 → 24.000) |

### Profil & sosial

`profile` · `banner` · `rank` · `userinfo` · `avatar` · `serverinfo` · `botinfo` · `ping`
`ship` · `rate` · `8ball` · `coinflip` · `dice` · `meme` · `trivia`

### Moderasi (wajib izin)

`kick` · `ban` · `timeout` · `clear` · `warn` — semua cek permission role, bukan cuma percaya nama command.

### Utilitas

`invite` · `help` · `tiket` · `verify` · `247` · `setup-github` · `github-status` · `github-disable`

---

## 🖼️ Kartu profil & banner

Kartu profil menampilkan banner **GIF yang bergerak**, avatar, level + XP bar, koin,
peringkat server, badge, pekerjaan, streak, statistik, dan tanggal mulai main.

**8 banner bawaan** — gratis, naik level, atau beli:

| Banner | Syarat |
|---|---|
| 🌆 `neon` · 🌊 `ocean` · 🌸 `sakura` | gratis |
| 🌌 `galaxy` | Level 3 |
| 🔥 `fire` | Level 5 |
| 🌠 `aurora` | Level 8 |
| 🟩 `matrix` | Level 10 |
| 👑 `gold` (VIP) | beli 5.000 🪙 |

![Preview banner Zomai](assets/banners/preview.png)

Banner custom juga bisa: `banner <link gif>` — link divalidasi dulu (anti-SSRF), bukan asal tempel.

### Badge

| Badge | Didapat dari |
|---|---|
| 👑 Founder | pemilik bot |
| 🛠️ Developer | akses developer |
| 🔒 Kolektor DEV | punya item eksklusif |
| 🐉 Penjinak Naga | dapat Naga Zomai |
| 🔥 Streak 7+ · 💰 Sultan · 🏆 #1 · 🎖️ Veteran · ⚡ Rajin | progres pemain |

Badge tampil sebagai **ikon PNG** (di-upload sebagai *application emoji*, jadi kelihatan
seperti ikon game, bukan emoji teks). Kalau belum ke-upload, otomatis fallback ke emoji.

![Preview badge Zomai](assets/badges/preview.png)

---

## 💰 Ekonomi & progres

- **Level & XP** dari aktivitas; level buka banner baru dan menaikkan hasil kebun.
- **Streak harian** bikin hadiah naik (500 → 2.000).
- **Upgrade alat** (Lv.1–5): tiap level **+20% hasil** dan **+12% peluang barang langka**.
- **RTP taruhan diatur** biar koin nggak inflasi tanpa batas (`bet` 48% menang).
- **Transfer konservatif:** `pay` dan `rob` nggak pernah menciptakan koin baru — total kekal.

---

## 🛡️ Moderasi & manajemen server

- Moderasi **selalu cek izin Discord** — member biasa nggak bisa `ban`/`kick`/`clear` walaupun tahu command-nya.
- **Role otomatis** untuk member baru (`👤 Member`), `✅ Verified` sifatnya opt-in.
- **Panel tiket**: satu channel privat per tiket, tombol tutup dengan cek izin.
- **`zomai build`** membangun struktur server lengkap dalam sekali jalan — 30 role berwarna,
  6 kategori, 23 channel, emoji kustom, panel tiket & verifikasi. Idempotent, aman diulang.

---

## 🌍 Arsitektur multi-server

- Satu instance bot, banyak server — data ekonomi dipisah per server (`<guild>_<user>`).
- DM punya namespace sendiri (`dm_<user>`), nggak nyampur sama saldo server.
- Konfigurasi per server (channel notifikasi GitHub, banner, voice 24/7) disimpan per guild.
- Command owner di-scope: **founder bot** (semua aksi) vs **owner server** (cuma server sendiri).

---

## 🏗️ Infrastruktur

```mermaid
flowchart LR
    U[Pengguna Discord] -->|chat / slash| D[Discord API]
    D -->|gateway WebSocket| G[Bot gateway<br/>GitHub Actions]
    D -->|HTTP interactions| V[Vercel serverless]
    G --> S[(Penyimpanan terenkripsi<br/>AES-256-GCM)]
    V -->|verifikasi Ed25519| S
    G -->|commit data| GH[(Repo GitHub)]
    W[Workflow watchdog<br/>tiap 15 menit] -.->|nyalain kalau mati| G
    CDN[jsDelivr CDN] -->|banner & badge| D
```

| Komponen | Peran |
|---|---|
| **GitHub Actions** | Menjalankan gateway (24/7). Job 5 jam 45 menit → self-dispatch → nyambung lagi |
| **Watchdog** | Cek tiap 15 menit; kalau bot mati, langsung dinyalakan |
| **Vercel** | Endpoint interactions (verifikasi signature Discord) + webhook GitHub |
| **GitHub repo** | Penyimpanan data (ciphertext), juga jadi audit log perubahan |
| **jsDelivr** | Menyajikan GIF banner & PNG badge dengan cache global |

---

## 🔐 Arsitektur keamanan

| Lapisan | Implementasi |
|---|---|
| **Data at rest** | AES-256-GCM; nonce acak per penulisan; auth tag diverifikasi; file rusak → **berhenti**, bukan ditimpa |
| **Kunci** | Turunan kunci via scrypt (`DATA_KEY` opsional, fallback ke token bot) |
| **Interactions** | Verifikasi Ed25519 + tolak request kedaluwarsa (anti-replay) |
| **Webhook GitHub** | HMAC SHA-256, fail-closed, rate limit, tolak replay signature |
| **Endpoint admin** | Secret dari environment, **constant-time compare**, lockout 8 percobaan / 10 menit |
| **Info disclosure** | Error publik generik; `/api/health` nggak pernah keluarkan ID/token |
| **CI/CD** | Actions di-pin ke commit SHA, least-privilege `permissions`, PR dari fork nggak dapat secret |
| **Koordinasi** | Moderasi cek izin asli Discord, bukan nama command |

Detail & hasil audit ada di [`SECURITY.md`](SECURITY.md). **Jangan pernah** menempel token/secret
di issue, PR, atau screenshot — kalau kejadian, anggap bocor dan rotasi di provider asalnya.

---

## 📸 Screenshot & demo

Repo ini **belum** menyimpan screenshot UI Discord (biar nggak ada gambar palsu/rekayasa).
Yang tersedia memang aset asli dari bot:

- `assets/banners/preview.png` — contact sheet 8 banner animasi (frame asli dari GIF-nya)
- `assets/badges/preview.png` — 4 badge PNG yang dipakai di profil

Untuk video demo, lihat **[`demo-assets/README.md`](demo-assets/README.md)** — ada storyboard
45–60 detik, daftar interaksi yang perlu direkam, dan cara menempel videonya ke README ini.

---

## 🧰 Teknologi

| Bagian | Stack |
|---|---|
| Runtime | Node.js ≥ 18 (CommonJS) |
| Discord | discord.js v14 + `@discordjs/voice`, `opusscript` |
| Web/API | Node serverless functions (Vercel), API Node murni tanpa framework |
| Kriptografi | `node:crypto` — AES-256-GCM, scrypt, Ed25519, HMAC |
| Data | JSON terenkripsi di repo (tanpa database eksternal) |
| Aset | ImageMagick untuk produksi GIF/PNG, jsDelivr untuk distribusi |
| Test | `node --test` (bawaan Node, tanpa dependency tambahan) |

---

## 🧑‍💻 Development

```bash
npm ci            # install dependency sesuai lockfile
cp .env.example .env   # isi DISCORD_TOKEN (jangan commit .env!)
npm test          # test keamanan: enkripsi, API auth, anti-replay
npm start         # jalankan bot
```

Struktur penting:

```
src/
  commands/      # 24 modul command (ekonomi, game, moderasi, owner…)
  events/        # messageCreate, interactionCreate, guildMemberAdd, ready
  utils/         # store (enkripsi), economy, life, banners, badges, scope, ratelimit…
api/             # endpoint Vercel: interactions, github-webhook, setup, health…
assets/          # banner GIF & badge PNG (dipakai lewat CDN)
data/            # data runtime — TERENKRIPSI, jangan diedit manual
test/            # regression test keamanan
tools/           # script pembuat banner
```

Aturan main: **jangan pernah** commit `.env`, token, atau data plaintext.
Kalau nambah command, pakai pola yang sudah ada (`data` + `execute`) supaya otomatis
jalan di chat biasa maupun slash.

---

## 🤝 Kontribusi

Kontribusi terbuka, tapi baca dulu **[`CONTRIBUTING.md`](CONTRIBUTING.md)** — singkatnya:
satu PR satu topik, jangan bawa secret, sertakan cara uji, dan jangan ubah perilaku
keamanan tanpa alasan jelas.

---

## 📄 Lisensi

MIT — lihat [`LICENSE`](LICENSE).

---

## 🖥️ Self-hosting (opsional)

<details>
<summary>Klik kalau kamu memang mau menjalankan instance sendiri</summary>

1. Buat aplikasi di [Discord Developer Portal](https://discord.com/developers/applications), ambil **Bot Token**.
2. `npm ci`, copy `.env.example` → `.env`, isi `DISCORD_TOKEN` + `CLIENT_ID`.
3. `npm run deploy` untuk mendaftarkan slash command (atau buka `/api/setup` kalau pakai mode Vercel).
4. `npm start`.

Untuk mode 24/7 seperti yang dipakai di sini: gateway di GitHub Actions (`.github/workflows/bot-online.yml`)
+ webhook/interactions di Vercel. Isi secret lewat **GitHub Actions secrets** dan **Vercel env**,
jangan lewat file yang di-commit.

Panduan deploy lama (Railway/Render) masih ada di [`DEPLOY.md`](DEPLOY.md), tapi yang **dipakai sekarang**
adalah kombinasi GitHub Actions + Vercel.

</details>

<div align="center">

**Zomai** — dibuat buat server yang rame, dirawat biar tetap online.

</div>
