# 🤖 Zomai — Discord Bot

Bot Discord multifungsi: cek Roblox, cek GitHub, sync notifikasi GitHub, moderasi, fun & utility.
**Bisa dipakai di semua server** — tinggal invite bot, semua command langsung bisa dipakai.

## ✨ Fitur

> 📊 Mau laporan lengkap semua yang udah dibangun (fitur, hasil uji keamanan, todo)? Lihat **[PROGRESS.md](PROGRESS.md)**.


### 🎮 Roblox
| Command | Deskripsi |
|---|---|
| `/roblox <username>` | Cek akun Roblox lengkap: avatar, join date, followers, status banned, online |
| `/roblox-search <keyword>` | Cari user Roblox berdasarkan kata kunci |

### 🐙 GitHub (cek akun & repo langsung dari Discord)
| Command | Deskripsi |
|---|---|
| `/github-check <username>` | **Cek akun GitHub** — info lengkap user + 5 repo terbaru |
| `/github <owner/repo>` | Info repository (stars, forks, language, dll) — ketik `github zomop` juga bisa, tampil profil user |
| `/github-user <username>` | Info user GitHub + repo terbaru |
| `/github-pr <owner/repo>` | List Pull Request yang terbuka |
| `/setup-github #channel` | Admin: atur channel notifikasi GitHub untuk server ini |
| `/github-status` | Lihat status sync GitHub server ini |
| `/github-disable` | Matikan notifikasi GitHub server ini |

**Webhook otomatis** — bot kirim notifikasi ke channel yang sudah diatur setiap ada:
- 🔀 PR dibuka / di-merge (accept) / ditutup / dibuka kembali
- 📤 Push commit baru
- 🐛 Issue dibuka / ditutup
- 🚀 Release baru
- ⭐ Star baru
- 🍴 Fork baru
- ⚙️ Workflow run selesai/gagal

### 🛠️ Utility
`/ping` `/avatar` `/serverinfo` `/userinfo` `/botinfo` `/invite` `/help`

### 🎲 Fun
`/8ball <pertanyaan>` `/coinflip` `/dice` `/meme`

### 🛡️ Moderasi
`/kick` `/ban` `/timeout` `/clear` `/warn` (butuh permission admin/mod)

---

## 💡 Soal "Channel" — penjelasan simpel

**Channel** = tempat chat di Discord. Contoh: `#general`, `#pengumuman`, `#github-log`.

Bot ini punya 2 cara kerja:

1. **Command manual (tanpa channel)** — semua command seperti `/github-check torvalds` atau `/roblox builderman` bisa dipakai langsung di channel mana saja, di server mana saja. **Tidak butuh setting channel.**

2. **Notifikasi otomatis (pakai channel)** — kalau mau bot *otomatis* kirim info setiap ada PR/push di GitHub, bot butuh tahu harus kirim ke channel mana. Caranya:
   - Admin server ketik: `/setup-github #github-log`
   - Selesai! Bot akan kirim notifikasi GitHub ke `#github-log` di server itu.
   - Tiap server bisa pilih channel sendiri-sendiri. Bot tetap 1 bot untuk semua server.

Jadi: **command = langsung pakai. Notifikasi otomatis = atur channel sekali pakai `/setup-github`.**

---

## 🚀 Deploy 24 Jam (dari HP)

Lihat **[DEPLOY.md](./DEPLOY.md)** — deploy ke Railway/Render dalam 2 menit dari browser HP, bot online 24 jam tanpa laptop.

## 🚀 Cara Setup (lokal / laptop)

### 1. Buat Discord Application & Bot

1. Buka https://discord.com/developers/applications → **New Application**
2. Catat **Application ID** (General Information)
3. Menu **Bot** → **Reset Token** → copy token bot
4. Aktifkan **Privileged Gateway Intents**:
   - ✅ Server Members Intent
   - ✅ Message Content Intent
5. Invite bot ke server kamu:
   ```
   https://discord.com/oauth2/authorize?client_id=1573709992291475497&permissions=8&scope=bot%20applications.commands
   ```

### 2. Install & Konfigurasi

```bash
git clone https://github.com/zomop/Zomai.git
cd Zomai
npm install
cp .env.example .env
```

Edit `.env`:
```env
DISCORD_TOKEN=token_bot_kamu
CLIENT_ID=application_id_kamu
GUILD_ID=           # kosong = global (semua server), isi ID server = cepat muncul
GITHUB_WEBHOOK_SECRET=secret_random
PORT=3000
```

### 3. Deploy Commands & Jalankan

```bash
npm run deploy   # daftarkan slash commands (sekali saja)
npm start        # jalankan bot + webhook server
```

> ⚠️ `npm run deploy` dan `npm start` harus dijalankan dari komputer/server yang bisa akses internet ke `discord.com` (misal laptop kamu, bukan sandbox yang diblokir).

---

## 🔗 Pasang GitHub Webhook (opsional, untuk notifikasi otomatis)

1. Deploy bot ke server (Railway/Render/VPS) atau jalankan lokal dengan ngrok:
   ```bash
   ngrok http 3000
   ```
2. Di GitHub Repo → **Settings** → **Webhooks** → **Add webhook**:
   - **Payload URL:** `https://domain-kamu.com/webhook/github`
   - **Content type:** `application/json`
   - **Secret:** sama persis dengan `GITHUB_WEBHOOK_SECRET` di `.env`
   - **Events:** pilih *Pull requests, Pushes, Issues, Releases, Stars, Forks, Workflow runs*
3. Di Discord, admin ketik `/setup-github #channel` untuk pilih channel tujuan.
4. Test dengan buat PR / push commit → notifikasi muncul di channel 🎉

---

## 📁 Struktur Project

```
Zomai/
├── src/
│   ├── index.js              # Entry point bot
│   ├── deploy-commands.js    # Deploy slash commands
│   ├── config/               # Config dari .env
│   ├── commands/             # Semua slash commands
│   ├── events/               # Event handlers (ready, interaction)
│   ├── utils/                # Helper Roblox API, GitHub API, embed
│   └── webhook/              # GitHub webhook server (Express)
├── data/                     # Channel GitHub per-server (otomatis dibuat)
├── .env.example
└── package.json
```

---

## 🔧 Troubleshooting

| Masalah | Solusi |
|---|---|
| Command tidak muncul | Jalankan `npm run deploy` lagi. Global command butuh ~1 jam, pakai `GUILD_ID` untuk instan |
| Bot tidak bisa kick/ban | Pastikan role bot di atas role user, dan permission sudah di-enable |
| Webhook 401 | Secret di GitHub harus sama persis dengan `.env` |
| Roblox API error | Coba lagi, rate limit Roblox kadang ketat |
| `DISCORD_TOKEN` error | Token salah / bot belum di-invite |

---

## 📝 Lisensi

MIT — bebas dipakai & dimodifikasi.

---

## 💬 Command tanpa slash (baru)

Kamu **tidak wajib** pakai slash. Cukup ketik di chat:

```
roblox builderman
rbx builderman
.roblox builderman
!roblox builderman
daily
work
hunt
slots 100
rps batu 50
```

Slash command tetap jalan semua (`/roblox`, `/daily`, …).

## 🌍 Bisa dipakai siapa saja, di server mana saja, dan lewat DM

- **Server mana pun**: tinggal invite bot-nya (`invite`), semua command langsung jalan. Tiap server punya data ekonomi sendiri (saldo, level, leaderboard terpisah).
- **DM / chat pribadi**: kirim pesan langsung ke bot, contoh `help`, `daily`, `roblox builderman`, `gh zomop`. Saldo DM disimpan terpisah dari saldo server.
- Command yang **wajib di server**: `serverinfo`, `setup-github`, `github-status`, `github-disable`, dan moderasi (`kick`, `ban`, `timeout`, `clear`, `warn`) — semuanya ngasih pesan jelas kalau dipanggil dari DM.

## 🔒 Command owner (tersembunyi)

Ada **2 tingkat akses**:

| Tingkat | Siapa | Boleh apa |
|---|---|---|
| 👑 **Founder bot** | pemilik aplikasi Discord (otomatis) / `OWNER_IDS` | **akses tertinggi**: semua aksi, di server mana pun & DM, termasuk `stats`/`claim` |
| 🛡️ **Owner server** | pemilik server / yang punya Administrator | bangun server-nya sendiri (`build`, `roles`, `channels`, `emoji`, `say`, `tiket`) |

Orang lain ngetik `zomai` → **nggak dibalas apa-apa**, dan command ini **nggak muncul di `help`** maupun daftar slash.

**Balasannya privat** — cuma kelihatan 1 orang biar nggak ganggu chat orang lain:
- lewat slash → *ephemeral* (cuma kamu yang lihat)
- lewat chat biasa → balasan **otomatis dihapus 30 detik**, pesan pemicunya juga dihapus
- `zomai dm` → panel dikirim ke DM kamu, di channel nggak ada jejak

| Command | Fungsi |
|---|---|
| `zomai` / `zomai panel` | Panel owner |
| `zomai build` | Bangun server lengkap: 30 role + **5 role pemisah** + 6 kategori + 23 channel + 6 emoji + panel tiket & verifikasi |
| `zomai roles` | Cuma role (staff, spesial, member + pemisah) |
| `zomai channels` | Cuma kategori & channel (termasuk pesan sambutan + aturan) |
| `zomai emoji` | Cuma emoji kustom (`:zomai_coin:` `:zomai_heart:` `:zomai_star:` `:zomai_shield:` `:zomai_crown:` `:zomai_check:`) |
| `zomai say <pesan>` | Kirim pengumuman ke channel sekarang |
| `zomai stats` | Jumlah server, user, ping, uptime, jumlah akun ekonomi |
| `zomai bersih` | Hapus channel **duplikat kosong** (mis. sisa klik tiket dobel) |
| `zomai whoami` | Lihat ID kamu + owner terdaftar |
| `zomai claim <kode>` | Darurat: klaim akses owner kalau deteksi otomatis gagal (`OWNER_SECRET`, default `SETUP_SECRET`) |

**Struktur role yang dibangun (`zomai build`)** — dari atas ke bawah, tiap role warnanya beda:

```
━━━━━━ 👑 OWNER ━━━━━━            ← role pemisah
👑 Owner
━━━━━━ 🛡️ STAFF TEAM ━━━━━━       ← role pemisah
🔰 Admin • 🛡️ Moderator • 🔧 Helper • 🎉 Event Host • 🤖 Bot Dev
━━━━━━ ⭐ SPESIAL ━━━━━━          ← role pemisah
💎 VIP • 🚀 Booster • 🏆 Legend • 🤝 Partner • 🎨 Artist
━━━━━━ 👥 BIASA ━━━━━━            ← role pemisah
👤 Member • ✅ Verified • 🔥 Aktif • 🌱 Newbie • 💤 AFK • 🔇 Muted
━━━━━━ 🎨 WARNA ━━━━━━            ← role pemisah
🔴 Merah • 🟠 Oranye • 🟡 Kuning • 🟢 Hijau • 🔵 Biru • 🟣 Ungu • 🟤 Coklat • ⚫ Hitam
```

Build-nya **idempotent** — dijalankan berkali-kali nggak bikin dobel.

## 👑 Konten khusus Developer / Founder

Buat pemilik bot (founder) — nggak bisa didapet orang lain:

| Item | Harga jual | Drop |
|---|---|---|
| 🐉 Naga Zomai | 6.000 | 12% tiap `mancing` |
| 🌌 Ikan Kosmik | 3.500 | 12% tiap `mancing` |
| 🔷 Intan Dev | 9.000 | 12% tiap `nambang` |
| 💠 Kristal Inti | 5.000 | 12% tiap `nambang` |
| 🌿 Akar Dunia | 8.000 | 12% tiap `tebang` |
| 🪵 Kayu Void | 4.200 | 12% tiap `tebang` |

Plus 🌻 **Bunga Developer** — `farm tanam bunga_dev`, benih 2.500 → panen **18.000** (15 menit).

Item DEV dapat **+bonus koin 250–600** waktu dapet, ditandai 🔒 di `inv`, dan bisa dijual normal.

**Badge profil** (otomatis muncul, pakai **ikon PNG**): 👑 Founder • 🛠️ Developer • 🔒 Kolektor DEV • 🐉 Penjinak Naga.

`zomai dev` → panel developer + **hadiah founder**: otomatis dikasih **1 item DEV tiap jenis** (sekali). Mau lagi: `zomai dev isi`.
Panel ini **senyap** buat yang bukan founder.

### 🏅 Badge PNG (bukan emoji teks)
- Ikonnya file PNG 128×128 transparan di `assets/badges/`: `founder.png`, `developer.png`, `collector.png`, `naga.png`.
- Di-upload jadi **application emoji** bot → muncul di semua server & DM sebagai gambar, jadi kelihatan kayak ikon game.
- Otomatis dipasang waktu bot online (6 detik setelah ready), atau manual: `zomai badges` (khusus founder).
- Kalau belum sempat ke-upload, bot otomatis balik ke emoji teks — profil nggak pernah rusak.

## 🛡️ Keamanan endpoint

Semua endpoint publik dijaga:

| Endpoint | Perlindungan |
|---|---|
| `/api/setup` | `?secret=<SETUP_SECRET>` (constant-time compare) |
| `/api/channels`, `/api/app-info` | `?secret=<SETUP_SECRET>` |
| `/api/github-webhook` | HMAC `x-hub-signature-256` + **fail-closed** (kalau `GITHUB_WEBHOOK_SECRET` kosong, endpoint mati) + rate limit 20 pesan/menit + tolak replay |
| `/api/interactions` | verifikasi Ed25519 dari Discord |
| `/api/health` | cuma status ada/nggak (tanpa ID/token) |

**Data pemain dienkripsi.** Isi `data/*.json` (ID Discord + saldo) disimpan sebagai
AES-256-GCM dengan kunci turunan dari `DISCORD_TOKEN`, jadi repo publik cuma menampilkan
ciphertext. Kalau `DISCORD_TOKEN` diganti, file lama nggak bisa dibuka — bot sengaja
**menolak menulis** (biar data nggak ketimpa) sampai token lama dipakai lagi.

**Penting:** secret jangan pakai contoh di dokumentasi. Buat yang random, contoh:

```bash
openssl rand -hex 24   # → tempel ke env SETUP_SECRET / GITHUB_WEBHOOK_SECRET
```

Kalau `SETUP_SECRET`/`GITHUB_WEBHOOK_SECRET` sempat ke-commit atau ketulis di repo publik, **anggap bocor** → ganti & redeploy.

## 🔔 Notifikasi GitHub otomatis ke `#staff-log`

Nggak perlu setting webhook manual. Workflow `.github/workflows/github-to-discord.yml` otomatis kirim ke Discord setiap:

| Event | Contoh isi |
|---|---|
| push | judul commit + hash + branch |
| pull_request | dibuka / di-merge / ditutup / siap review |
| issues | dibuka / ditutup |
| release | tag + catatan rilis |
| watch (⭐) | star baru + total star |
| fork (🍴) | repo di-fork |

- Channel dicari **otomatis**: `#staff-log` → `#github` → `#webhook` → `#mod-log` → `#staff-chat`.
- Kalau bot ada di **beberapa server**, notifikasi dikirim ke channel itu di **semua server** (1 channel per server).
- Commit data bot (`[skip ci]`) dilewati, jadi channel nggak spam.
- Mau tes? Buka **Actions → GitHub → Discord (staff log) → Run workflow**.
- Cek channel yang bakal dipakai: `/api/channels?secret=<SETUP_SECRET>`.
- Kalau mau ganti tujuan: set env/repo-secret `DISCORD_CHANNEL_ID` = ID channel.

> Alternatif (kalau mau webhook GitHub asli): pasang webhook ke `https://zomai-bot-andre-dev4.vercel.app/api/github-webhook` dengan secret `GITHUB_WEBHOOK_SECRET`. Endpoint ini juga auto-deteksi channel yang sama.

## 🎫 Tiket & ✅ Verifikasi

- **Auto-role**: siapa pun yang join otomatis dapat **👤 Member** (event `guildMemberAdd`).
- **Verifikasi**: klik tombol di `#verify` atau ketik `verify` → dapat **✅ Verified**.
- **Tiket**: klik **🎫 Buka Tiket** di `#buat-tiket` atau ketik `tiket` → bot bikin channel **privat** (`#tiket-username`) yang cuma bisa dilihat user + staff. Selesai? Klik **🔒 Tutup Tiket** / `tiket tutup`.
- Semua tombol ditangani di Vercel (`/api/interactions`), jadi tetap jalan walau bot gateway sedang reconnect.

## 🔊 Mode 24/7 — bot nempel di voice channel

```
247            → Zomai masuk voice channel kamu sekarang, stay terus
247 status     → cek channel + status koneksi
247 keluar     → keluar & matiin mode 24/7
```

- Bot masuk dalam mode **deaf** (nggak dengerin siapa-siapa) dan mengirim frame sunyi biar Discord nggak motong koneksi.
- Koneksi putus / bot dipindah orang → **otomatis nyambung lagi** (±3 detik).
- Channel disimpan di `data/vc247.json`, jadi tiap bot restart (±6 jam di GitHub Actions) **otomatis masuk lagi** (±3 detik setelah bot online).
- Tiap **60 detik** ada monitor: kalau koneksi nggak `ready` atau channel-nya pindah/dihapus, bot langsung nyambung lagi.
- **Kenapa cuma ±6 jam?** Itu batas maksimal 1 job GitHub Actions (gratis, tanpa kartu kredit). Jadi bot di-restart otomatis tiap ±5 jam 45 menit, lalu masuk lagi ke voice — total mati cuma ±1 menit tiap 6 jam. Kalau bot somehow nggak nyala, **watchdog** (cek tiap 15 menit) langsung nyalain.
- Butuh permission **Connect** + **Speak** di channel itu.
- Alias: `vc` / `voice` / `stay` / `nempel`.

## 🌱 Game kehidupan (baru)

Buat bikin server rame — semua hasil masuk **tas** dulu, terus dijual.

```
fish        🎣 mancing        30 dtk   → lele … Paus Naga (950 🪙)
mine        ⛏️ nambang        45 dtk   → batu … Bijih Mitos (1.600 🪙)
chop        🪓 nebang         40 dtk   → kayu … Kayu Mitos (1.300 🪙)
farm        🌱 kebun          —        → tanam padi/jagung/cabai/labu, panen 3–12 menit
beg         🥺 ngemis         2,5 mnt  → 20–110 🪙 (12% malah diusir)
rob @user   😈 maling         10 mnt   → 45% sukses, gagal bayar denda 10%
inv         🎒 tas + total nilai jual
sell all    💰 jual semua
shop        🛒 upgrade alat: tiap level +20% hasil, +12% peluang langka
```

- Alat Lv.1 → Lv.5: 1.500 / 4.500 / 11.000 / 24.000 🪙.
- Kebun dapat bonus dari level karakter.
- Alias: `mancing`, `nambang`, `tebang`, `tanam`, `panen`, `ngemis`, `maling`, `tas`, `jual`, `toko`.

## ⚡ Bypass cooldown (khusus founder)

```
zomai bypass          → nyalain/matiin (toggle)
zomai bypass on|off   → langsung set
zomai bypass status   → cek status
```

- Cuma **founder bot** (akun owner aplikasi) yang bisa. User lain → bot diam total, nggak ada balasan.
- Kalau aktif: **semua cooldown** (daily, work, hunt, fish, mine, chop, farm, beg, rob) jadi **0** buat ID founder.
- Statusnya disimpan di `data/bypass.json`. Bisa juga lewat env `BYPASS_IDS=id1,id2` (kalau mau akun lain ikut).
- Di kartu profil muncul badge **⚡ Bypass**.

## 🖼️ Kartu profil & banner animasi

```
profile            → kartu profil kamu (privat)
kartu              → sama, alias
banner             → galeri 8 banner + status
banner galaxy      → pakai banner
banner random      → acak dari yang kebuka
banner beli gold   → beli banner VIP pakai koin
banner <link gif>  → banner custom (gif/png/jpg/webp)
banner off         → balik ke default
```

Kartu profil isinya: **banner GIF yang gerak**, avatar, level + XP bar, koin, peringkat server, badge otomatis, pekerjaan, streak, jumlah command/buruan/taruhan, dan kapan mulai main.

| Banner | Syarat |
|---|---|
| 🌆 neon · 🌊 ocean · 🌸 sakura | gratis |
| 🌌 galaxy | Level 3 |
| 🔥 fire | Level 5 |
| 🌠 aurora | Level 8 |
| 🟩 matrix | Level 10 |
| 👑 gold (VIP) | beli 5.000 🪙 |

![preview banner](assets/banners/preview.png)

- File GIF ada di `assets/banners/`, **dibuat sendiri**: art dasar hasil generate, lalu dianimasikan lewat ImageMagick (`tools/animate-banners.sh`) — efek zoom-in halus + sapuan cahaya yang jalan, 480×120, 16–18 frame, loop mulus.
- Generasi lama (gradasi prosedural) masih ada di `tools/make-banners.py`.
- Disajikan lewat CDN jsDelivr (`cdn.jsdelivr.net/gh/zomop/Zomai@main/assets/banners/*.gif`) supaya Discord bisa memutarnya. Mau CDN sendiri? Set `BANNER_CDN`. Ganti isi GIF → naikin `BANNER_VER` biar cache Discord/CDN ke-refresh.
- Semua balasan **privat**: slash = ephemeral, chat biasa = pesan bot + pesan pemicu dihapus otomatis.

## 💰 Ekonomi & game ala owo

| Command | Fungsi | Cooldown |
|---|---|---|
| `balance` / `bal` | Saldo koin, level, pekerjaan | — |
| `daily` / `harian` | Hadiah harian + streak (maks 2.000) | 24 jam |
| `work` / `kerja` | Gaji sesuai pekerjaan | 45 menit |
| `job [nama]` | Lihat / ganti pekerjaan | — |
| `hunt` / `buru` | Berburu hewan (ada Naga langka) | 30 detik |
| `bet <koin>` | Taruhan 48% menang | — |
| `pay @user <koin>` / `tf` | Transfer koin | — |
| `leaderboard` / `lb` | 10 terkaya di server | — |
| `profile` / `profil` / `kartu` | **Kartu profil**: banner GIF animasi, level, badge, peringkat | — |
| `banner [nama\|url\|off\|random]` | Ganti banner kartu profil (8 preset + custom) | — |
| `fish` / `mancing` | 🎣 Mancing, hasil masuk tas | 30 dtk |
| `mine` / `nambang` | ⛏️ Nambang bijih | 45 dtk |
| `chop` / `tebang` | 🪓 Nebang pohon | 40 dtk |
| `farm` / `tanam` / `panen` | 🌱 Kebun: tanam bibit → panen (3–12 menit) | — |
| `beg` / `ngemis` | 🥺 Recehan receh | 2,5 mnt |
| `rob @user` / `maling` | 😈 Maling koin (45% berhasil, gagal kena denda) | 10 mnt |
| `inv` / `tas` | 🎒 Isi tas + nilai jual | — |
| `sell <barang\|all>` / `jual` | 💰 Jual hasil buruan | — |
| `shop` / `toko` | 🛒 Upgrade pancingan/beliung/kapak (Lv.1–5) | — |
| `slots <taruhan>` | Slot machine | — |
| `rps batu\|gunting\|kertas [taruhan]` | Suit lawan bot | — |
| `tiket [buka\|tutup]` | Buka/tutup tiket bantuan (channel privat) | — |
| `verify` | Ambil role ✅ Verified | — |
| `trivia` | Kuis (85+ soal), jawab di chat — **langsung dibalas benar/salah**, menang 200 koin, 3 tebakan/orang | 90 detik/orang |
| `ship @user` / `rate @user` | Fun | — |

Level & XP naik otomatis tiap kali pakai command. Data disimpan di `data/economy.json`
(di-commit otomatis oleh bot tiap ±5 menit), jadi **tidak hilang saat bot restart**.
