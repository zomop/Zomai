# 📊 Progres Zomai — laporan lengkap

Terakhir diupdate: **2 Desember 2026** • commit `14a6ee0` (PR #35) • semua udah live.

> Bot Discord multifungsi yang **nggak butuh setup**, bisa dipakai di server mana pun dan lewat DM,
> dengan ekonomi + game, kartu profil bergambar, dan konten rahasia khusus founder.

---

## 📈 Angka singkat

| Item | Jumlah |
|---|---|
| Pull request selesai | **35** (PR #1 → #35) |
| Modul command | **24 file** di `src/commands/` |
| Baris kode | **±7.700** (`src/` + `api/`) |
| File project | 64 (`src/`, `api/`, `.github/`) |
| Banner animasi | 8 (dibuat sendiri, GIF 480×120) |
| Badge | 4 PNG + 6 emoji |
| Item eksklusif founder | 6 item + 1 tanaman |
| Uptime | 24/7 di GitHub Actions (auto-restart tiap 5 jam 45 mnt + watchdog 15 mnt) |

---

## 🗓️ Perjalanan (35 PR)

| Ronde | Yang dikerjain |
|---|---|
| **1. Fondasi** (#1–#5) | Bot dasar, command Roblox/GitHub, ekonomi ala owo, **command tanpa slash**, simpan data tiap 5 menit, panduan deploy dari HP |
| **2. Online 24/7** (#2, #3, #19) | Mode Interactions di Vercel + gateway di GitHub Actions, self-relaunch, watchdog anti-offline |
| **3. Bisa dipakai siapa aja** (#10–#12) | Multi-server & DM (data terpisah per server), owner panel tersembunyi, server builder zero-config, tiket & verifikasi, role berjenjang |
| **4. Notifikasi GitHub** (#13–#16) | Repo otomatis nyambung ke `#staff-log`, notif push/PR/issue ke semua server, `zomai bersih` |
| **5. Kartu profil & banner** (#17–#18) | Banner GIF animasi, kartu profil lengkap (level, XP bar, peringkat, badge) |
| **6. Game kehidupan** (#20) | Mancing/nambang/tebang/kebun, tas & jual, upgrade alat, bypass cooldown founder |
| **7. Security sweep** (#21–#28) | Uji abuse & hack live, tutup exploit ban/kick/clear, enkripsi data AES-256-GCM, ratelimit, lockout, auto-migrasi plaintext → terenkripsi |
| **8. Konten founder** (#29) | 6 item DEV + kebun DEV, panel `zomai dev`, badge & profil emas |
| **9. Polish (sekarang)** (#35) | **Badge PNG** (bukan emoji teks), **6 banner baru** buatan sendiri, hadiah item DEV langsung ke inventory |

---

## ✨ Fitur lengkap

### 🎮 Roblox
`roblox <user>` · `rbx` · `roblox-search` — avatar, join date, followers/following, status banned, online.

### 🐙 GitHub
`gh <user>` · `github <owner/repo>` · `github-pr` · `github-user` — profil, repo, PR terbuka.
`setup-github` · `github-status` · `github-disable` — notifikasi otomatis ke channel server.

### 🛠️ Utility & fun
`ping` · `botinfo` · `serverinfo` · `userinfo` · `avatar` · `invite` · `help`
`8ball` · `coinflip` · `dice` · `meme` · `ship` · `rate` · `trivia` (anti-spam, jawab real-time, menang 200 🪙)
`rps` (batu/gunting/kertas) · `slots` (slot taruhan)

### 🛡️ Moderasi
`kick` · `ban` · `timeout` · `clear` · `warn` — **cuma buat yang punya izin** (ini pernah jadi
celah kritis yang udah ditutup di PR #25).

### 💰 Ekonomi
| Command | Detail |
|---|---|
| `daily` | 500 → maks 2.000, naik +150 per hari streak |
| `work` | 90–450 koin tergantung job (7 job: petani → streamer), cooldown 45 menit |
| `hunt` | buruan hewan (Kelinci 20 → Naga Kecil 800), cooldown 30 detik |
| `slots` / `bet` | taruhan (EV −4%, biar ekonomi nggak bocor) |
| `pay` | transfer antar user (total koin kekal) |
| `leaderboard` | papan peringkat, crown 👑 buat founder |

### 🌱 Game kehidupan
| Aksi | Cooldown | Hasil |
|---|---|---|
| `fish` / `mancing` | 30 dtk | Lele 45 → Paus Naga 950 |
| `mine` / `nambang` | 45 dtk | Batu 40 → Bijih Mitos 1.600 |
| `chop` / `tebang` | 40 dtk | Kayu 35 → Kayu Mitos 1.300 |
| `farm` / `tanam` / `panen` | 3–12 mnt | padi, jagung, cabai, labu |
| `beg` / `ngemis` | 2,5 mnt | 20–110 (12% diusir) |
| `rob` / `maling` | 10 mnt | 45% sukses, gagal denda 10% |
| `inv` / `tas` · `sell all` / `jual` · `shop` / `toko` | — | tas, jual, upgrade alat Lv1–5 (1.500/4.500/11.000/24.000) |

### 🖼️ Kartu profil
`profile` / `kartu` — banner GIF bergerak, avatar, level + XP bar, koin, peringkat,
badge, pekerjaan, streak, statistik, tanggal main.
`banner` — 8 preset (neon, ocean, sakura, galaxy, fire, aurora, matrix, gold VIP), `banner random`, `banner off`, atau URL custom (divalidasi anti-SSRF).

### 🏅 Badge
- **PNG (baru)**: 👑 founder, `</>` developer, 🔮 kolektor DEV, 🐉 penjinak naga — di-upload sebagai *application emoji*, jadi tampil sebagai **gambar** di semua server & DM.
- **Emoji**: 🔥 streak 7+, 💰 sultan, 🏆 #1 server, 🎖️ veteran, ⚡ rajin, ✅ verified, ⚡ bypass.
- Kalau upload belum jalan, otomatis fallback ke emoji teks — profil nggak pernah rusak.

### 🔊 Mode 24/7 voice
`voice247 on|off|status` — bot nempel di VC, auto-rejoin kalau ke-disconnect, diinget setelah restart.

### 🎫 Tiket & ✅ verifikasi
Panel tiket, close tiket dengan cek izin, role `👤 Member` otomatis buat member baru,
`✅ Verified` opt-in (bukan dipaksa), semua role punya warna beda.

### 🔒 Konten eksklusif founder
| Item | Harga | Didapat dari |
|---|---|---|
| 🐉 Naga Zomai | 6.000 | mancing (drop DEV 12%) |
| 🌌 Ikan Kosmik | 3.500 | mancing |
| 🔷 Intan Dev | 9.000 | nambang |
| 💠 Kristal Inti | 5.000 | nambang |
| 🌿 Akar Dunia | 8.000 | nebang |
| 🪵 Kayu Void | 4.200 | nebang |
| 🌻 Bunga Developer | benih 2.500 → panen 18.000 | `farm tanam bunga_dev` |

- Drop item DEV: **12% per aksi**, plus bonus koin 250–600.
- `zomai dev` → panel developer + **hadiah 1 item tiap jenis** (sekali), `zomai dev isi` buat nambah lagi.
- Semua ini **cuma bisa didapat akun founder** — member rolls 60× = 0 item (udah diuji).

### 🔑 Owner panel (tersembunyi)
`zomai` → panel • `dm` • `say` • `tiket` • `bersih` • `bypass` • `whoami` • `badges` • `dev` •
`build` / `roles` / `channels` / `emoji` (bangun server otomatis) • `stats` • `claim`.
Bukan founder? **Bot diam total** — nggak muncul di `help`, nggak ada di daftar slash.

---

## 🛡️ Hasil uji keamanan (semua dibuktiin, bukan teori)

| Uji | Hasil |
|---|---|
| Eksploit ban/kick/clear lewat chat | **ditutup** — sekarang cek izin role |
| 10 slash command serentak | cuma **1** yang jalan |
| 300 pesan spam | cuma **6** diproses, sisanya diabaikan |
| 8× secret salah ke `/api/setup` | 401, lalu **429 lockout** |
| 40 request paralel (dupe koin) | **nol** duplikasi |
| `pay` / `rob` | total koin **kekal** (nggak bisa nambah dari udara) |
| Data ekonomi | **AES-256-GCM**, token salah → storage terkunci (bukan rusak) |
| Item DEV buat non-founder | **0 dari 60 roll** |
| Webhook palsu | ditolak (verifikasi signature) |

---

## 🏗️ Infrastruktur

| Bagian | Pakai apa |
|---|---|
| Bot gateway 24/7 | GitHub Actions (repo publik = menit gratis tanpa batas) |
| Web/API | Vercel (`zomai-bot-andre-dev4.vercel.app`) |
| Data | `data/*.json` terenkripsi, di-commit balik ke repo tiap beberapa menit |
| Gambar banner & badge | jsDelivr CDN (`@main`) → Discord bisa muter GIF langsung |
| Secrets | `.env` lokal, Vercel env, GitHub Actions secrets (nggak pernah masuk git) |

---

## 🚧 Yang belum selesai

1. **Banner `sakura` & `ocean`** masih versi gradasi lama — kena limit generate gambar, tinggal diganti.
2. **Repo masih ditandai "Template repository"** di GitHub → bikin label *Public template*. Perlu di-uncheck manual di **Settings → Template repository** (token agent nggak punya izin admin).
3. **Riwayat git lama** masih nyimpen `data/economy.json` versi plaintext → butuh history rewrite (izinkan force-push) kalau mau dibersihin.
4. **`api/channels.js`** masih nerima query secret lama `zomai2026` — perlu dihapus setelah endpoint baru kepakai.
5. **Repo harus tetap publik** — kalau di-private, Actions jadi 2.000 menit/bulan dan bot 24/7 bakal mati.

---

## ⚡ Cheat sheet

```
help                     daftar command (privat)
profile                  kartu profil + badge PNG
banner galaxy            ganti banner
daily / work / hunt      cari koin
fish / mine / chop       cari barang → sell all
farm tanam padi / panen  kebun
inv / shop               tas & upgrade
voice247 on              bot nempel di VC
zomai                    panel owner (diam buat orang lain)
zomai dev / dev isi      panel developer + item DEV
zomai badges             pasang ulang badge PNG
```
