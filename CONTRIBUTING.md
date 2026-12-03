# 🤝 Kontribusi ke Zomai

Terima kasih mau bantu! Repo ini adalah bot produksi yang **sudah jalan 24/7**, jadi
prioritasnya: jangan sampai perubahan kecil bikin bot mati atau data rusak.

## Alur kerja

1. **Fork** repo, atau buat branch dari `main` (jangan commit langsung ke `main`).
2. Satu PR = satu topik. Refactor besar jangan dicampur sama fix kecil.
3. Jalankan sebelum push:
   ```bash
   npm ci
   npm test            # test keamanan wajib hijau
   node --check <file> # untuk file yang kamu ubah
   ```
4. Buka PR dengan judul jelas + jelaskan **apa yang berubah** dan **cara mengujinya**.

## Yang tidak boleh

- ❌ Commit `.env`, token, secret, cookie, atau kredensial apa pun — termasuk di gambar/screenshot.
- ❌ Menaruh secret default di kode (`?? 'secret123'`) atau di `.env.example`.
- ❌ Melonggarkan kontrol keamanan cuma biar test lulus.
- ❌ Mengubah `data/*.json` secara manual (file itu terenkripsi; menulis plaintext bikin data terkunci).
- ❌ Menambah dependency besar tanpa alasan yang jelas.

## Menambah command

Ikuti pola modul yang sudah ada:

```js
module.exports = {
  data: new SlashCommandBuilder().setName('contoh').setDescription('...'),
  async execute(interaction) { /* ... */ },
};
```

Dengan pola itu, command otomatis bisa dipakai **tanpa slash** (`contoh`) maupun `/contoh`.
Balasan wajib privat (`private.js`) supaya nggak nyepam channel orang.

## Menambah endpoint

- Ada di `api/`, gaya Node serverless (`req`, `res`).
- Wajib: cek method, autentikasi (secret/HMAC/signature), rate limit, dan **jangan** bocorkan
  pesan error internal ke response.
- `.vercelignore` membuang folder `src/`, jadi helper harus di-inline di dalam file endpoint.

## Laporan keamanan

Jangan buka issue publik untuk celah keamanan — ikuti [`SECURITY.md`](SECURITY.md).

## Gaya kode

- CommonJS, 2 spasi, tanda kutip tunggal, titik koma.
- Komentar & pesan user pakai bahasa Indonesia yang santai (konsisten dengan kode yang ada).
- Nama variabel/fungsi tetap bahasa Inggris.
