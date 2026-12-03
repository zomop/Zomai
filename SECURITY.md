# 🔐 Keamanan Zomai

Dokumen ini menjelaskan model keamanan bot, hasil audit terakhir, dan cara melaporkan celah.

---

## Melaporkan celah

**Jangan** buka issue publik untuk celah keamanan.

- Hubungi pemilik repo lewat **DM Discord** atau **GitHub Security Advisory**
  (`Security` → `Report a vulnerability`).
- Sertakan: langkah reproduksi, dampak, dan (kalau ada) saran perbaikan.
- **Jangan** sertakan token/secret asli. Kalau kamu menemukan kredensial yang bocor,
  cukup sebutkan lokasinya.

Target respons: 3 hari kerja.

---

## Arsitektur pertahanan

| Lapisan | Implementasi | Catatan |
|---|---|---|
| **Data at rest** | AES-256-GCM (`node:crypto`) | Nonce acak 12 byte per penulisan, auth tag 16 byte diverifikasi saat dekripsi |
| **Kunci enkripsi** | scrypt(`DATA_KEY`) → fallback scrypt(token bot) | `DATA_KEY` disarankan supaya rotasi token nggak mengunci data |
| **Gagal dekripsi** | Store **berhenti menulis** (`blocked`) | Data nggak pernah ditimpa diam-diam |
| **Plaintext guard** | Tulisan plaintext ditolak kalau targetnya repo publik / file sebelumnya terenkripsi | Dev lokal tanpa token tetap boleh plaintext |
| **Envelope** | `iv` wajib 12 byte, `tag` wajib 16 byte | Envelope aneh = ditolak |
| **Interactions** | Verifikasi **Ed25519** + tolak timestamp > 10 menit | Anti-replay |
| **GitHub webhook** | HMAC SHA-256 + fail-closed + rate limit + tolak replay | Endpoint mati kalau secret kosong |
| **Endpoint admin** | Secret dari env, **constant-time compare**, lockout 8 gagal / 10 menit per IP | `setup`, `channels`, `app-info` |
| **Method guard** | Hanya `GET`/`POST` (interactions wajib `POST`) | Sisanya 405 |
| **Info disclosure** | Error publik generik, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff` | Detail internal cuma ke log server |
| **Otorisasi moderasi** | Cek permission Discord asli | Bukan cuma percaya nama command |
| **Rate limit chat** | Token bucket per user + anti-duplikasi | Spam 300 pesan → cuma 6 diproses |
| **CI/CD** | Actions di-pin ke SHA, `permissions` minimal, `persist-credentials: false` | PR dari fork nggak dapat secret |

---

## Hasil audit (Desember 2026)

| Temuan | Tingkat | Status |
|---|---|---|
| Secret contoh lama (nilai pendek, dulu tertulis di `.env.example` & workflow uji sementara) — nilainya sengaja tidak dicantumkan di sini | Sedang | **Sudah dihapus** dari kode & contoh env; endpoint produksi **menolak** nilai itu (diverifikasi: HTTP 401) |
| `data/github-channels.json` ditulis plaintext lewat `fs` (dan hilang tiap sesi Actions) | Sedang | **Diperbaiki** — sekarang lewat Store (terenkripsi + tersimpan) |
| Store bisa menulis plaintext kalau kunci tidak tersedia | Sedang | **Diperbaiki** — tulisan plaintext ke repo publik ditolak |
| `/api/channels` & `/api/app-info` tanpa anti brute-force | Sedang | **Diperbaiki** — lockout per IP |
| Endpoint mengembalikan `e.message` internal | Rendah | **Diperbaiki** — diganti pesan generik |
| Interactions tanpa cek kesegaran timestamp | Rendah | **Diperbaiki** — toleransi 10 menit |
| Actions pakai tag mengambang (`@v4`), `npm install`, checkout menyimpan kredensial | Rendah | **Diperbaiki** — SHA pin, `npm ci`, `persist-credentials: false` |
| Nilai secret lama tersisa di riwayat git | Rendah | **Diterima** — nilai itu sudah tidak valid; lihat catatan riwayat di bawah |
| Data ekonomi plaintext di riwayat git (36 blob, 27 Nov – 1 Des 2026) | Rendah–Sedang | **Belum dituntaskan** — butuh izin pemilik untuk rewrite riwayat |

### Catatan riwayat git

Repo ini publik, dan **riwayat lama** masih menyimpan `data/*.json` versi plaintext
(ID Discord + saldo game, ID server/channel — **tanpa token/kredensial**). Sejak enkripsi
aktif, semua penulisan baru berupa ciphertext.

**Rewrite riwayat sengaja TIDAK dilakukan.** Alasannya teknis: GitHub menyimpan ref PR
(`refs/pull/<n>/head`) dan ref lain yang menahan commit lama tetap *reachable*. Jadi
force-push + `filter-repo` cuma mengubah lineage `main`, sementara blob lama **tetap bisa
dibuka** lewat URL commit/PR dan clone sebelumnya — nol manfaat keamanan, tapi merusak
jejak 38 PR.

Kalau paparan ini mau benar-benar dihilangkan, pilihannya:

| Cara | Efek |
|---|---|
| Minta **GitHub Support** purge commit tertentu | Riwayat bersih, PR tetap ada |
| Repo dijadikan **private** | Tidak publik lagi (⚠️ Actions jadi 2.000 menit/bulan → bot 24/7 mati) |
| **Hapus & buat ulang** repo | Riwayat hilang total, semua PR/history hilang |

Mitigasi yang sudah aktif dan cukup untuk data jenis ini: enkripsi sejak penulisan +
guard anti-plaintext + kunci tidak pernah masuk repo.

---

## Kredensial yang perlu rotasi manual

Kalau sebuah secret pernah muncul di tempat publik, mengganti environment variable
**tidak** membatalkan nilai lama. Rotasi harus di provider asalnya:

| Kredensial | Rotasi di |
|---|---|
| Discord bot token | Developer Portal → Bot → Reset Token (lalu update Actions secret + Vercel env) |
| `SETUP_SECRET` / `GITHUB_WEBHOOK_SECRET` | Buat nilai baru (`openssl rand -hex 24`), update di Vercel env + GitHub webhook |
| GitHub PAT (kalau dipakai) | GitHub → Settings → Developer settings → Tokens → Revoke |
| Vercel token | Vercel → Account Settings → Tokens → Revoke |

Setelah rotasi token bot: data lama perlu dibuka pakai token **lama** dulu (atau `DATA_KEY`)
supaya tidak terkunci.

---

## Yang di luar cakupan

- Serangan fisik/akun Discord pribadi pemilik.
- Celah di layanan pihak ketiga (Discord, GitHub, Vercel, jsDelivr).
