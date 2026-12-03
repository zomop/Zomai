# 🎬 Demo assets — storyboard & panduan rekam

Folder ini **belum** berisi video. Isinya: rencana rekaman yang bisa langsung dieksekusi
(dari HP pun bisa), supaya nanti tinggal taruh file `zomai-demo.mp4` di sini dan embed ke README.

> Jangan pernah pakai URL video palsu / placeholder yang mengarah ke video orang lain.

---

## Target

| | |
|---|---|
| Durasi | **45–60 detik** |
| Format | MP4 (H.264), 1080×1920 (portrait, rekaman HP) atau 1280×720 (landscape) |
| Nama file | `demo-assets/zomai-demo.mp4` (≤ 10 MB) |
| Thumbnail | `demo-assets/zomai-demo.jpg` |
| Audio | opsional; kalau ada musik, pakai yang bebas royalti |

---

## Storyboard

| Waktu | Adegan | Yang direkam | Command yang diketik |
|---|---|---|---|
| **00:00–00:05** | Pembuka | Layar server dengan bot online (status hijau), logo/nama Zomai | — |
| **00:05–00:12** | Antarmuka bot | Kirim pesan biasa, bot balas dalam embed, pesan pemicu kehapus otomatis | `help` |
| **00:12–00:20** | Kartu profil + banner | Kartu profil muncul: banner GIF bergerak, level, XP bar, badge PNG | `profile` lalu `banner galaxy` lalu `profile` |
| **00:20–00:28** | Ekonomi | Saldo & level naik, hadiah harian, streak | `daily`, `work` |
| **00:28–00:36** | Game kehidupan | Mancing → dapat barang, buka tas, jual semua | `fish`, `inv`, `sell all` |
| **00:36–00:44** | Moderasi & tool server | Aksi moderasi yang sopan (pakai akun uji!) + panel tiket | `warn @user alasan`, `tiket` |
| **00:44–00:52** | Integrasi GitHub | Notifikasi commit muncul di channel staff-log | `gh zomop/Zomai` |
| **00:52–00:60** | Penutup | Bot tetap online, panel owner (blur bagian sensitif), teks ajakan invite | — |

**Tips rekaman**

- Rekam di server uji, bukan server utama yang ramai.
- Untuk adegan moderasi, pakai akun kedua/uji — jangan ban/kick member asli.
- Di bagian terakhir, **jangan** tampilkan token, URL webhook, atau DM pribadi.
- Rekam dengan mode "Do Not Disturb" di HP biar notifikasi nggak ikut masuk.

---

## Cara memasukkan video ke README

GitHub **tidak** memutar file MP4 langsung dari repo, jadi pilih salah satu:

**A. Upload ke GitHub Release (paling gampang, tanpa akun lain)**

1. Repo → **Releases** → **Draft a new release** (tag mis. `demo-v1`).
2. Drag `zomai-demo.mp4` ke kotak attachments, copy URL-nya (`https://github.com/.../files/.../zomai-demo.mp4`).
3. Tambahkan di README:

   ```md
   https://github.com/zomop/Zomai/releases/download/demo-v1/zomai-demo.mp4
   ```

   GitHub otomatis membuat player untuk URL video berakhiran `.mp4`.

**B. Pakai GIF pendek (maks ±10 detik, ≤ 5 MB)**

Konversi potongan paling menarik ke GIF lalu embed seperti biasa:

```md
![Demo Zomai](demo-assets/zomai-demo.gif)
```

**C. YouTube (kalau ada channel)**

```md
[![Demo Zomai](demo-assets/zomai-demo.jpg)](https://www.youtube.com/watch?v=VIDEO_ID)
```

Setelah video jadi, ganti bagian **📸 Screenshot & demo** di `README.md` dengan embed di atas.

---

## Aset yang sudah ada (asli dari project)

| File | Isi |
|---|---|
| `../assets/banners/preview.png` | Contact sheet 8 banner (frame asli GIF) |
| `../assets/banners/*.gif` | 8 banner animasi 480×120 |
| `../assets/badges/preview.png` | 4 badge PNG yang dipakai di profil |
| `../assets/badges/*.png` | Badge 128×128 transparan |

Aset-aset ini bisa dipakai sebagai B-roll di video, jadi nggak perlu rekam ulang semuanya.
