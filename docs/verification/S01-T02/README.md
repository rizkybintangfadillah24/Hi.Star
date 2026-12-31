# S01-T02 · Bukti uji tipografi dan tata letak

Pengujian ini menggunakan Chromium 158.0.8127.0 dengan viewport terukur. Dasar fondasi berasal dari commit `65b716e` pada [PR #20](https://github.com/rizkybintangfadillah24/Hi.Star/pull/20). Kriteria mengacu ke [issue #3](https://github.com/rizkybintangfadillah24/Hi.Star/issues/3) dan wireframe Hi.Star v1.0.

## Cuplikan

- [Desktop 1440 px](desktop-1440.png)
- [HP 390 px](hp-390.png)

## Hasil pemeriksaan

| Lebar | Tiga judul, aksen, dan garis | Tombol | Potret | Gulir horizontal dan fokus |
| --- | --- | --- | --- | --- |
| 320 px | Utuh | Di bawah judul | Pas di dalam layar | Lulus |
| 390 px | Utuh | Di bawah judul | Pas di dalam layar | Lulus |
| 768 px | Utuh | Sejajar dengan judul | Pas di dalam layar | Lulus |
| 1024 px | Utuh | Sejajar dengan judul | Pas di dalam layar | Lulus |
| 1440 px | Utuh | Sejajar dengan judul | Pas di dalam layar | Lulus |

- **AC01** · Judul Rekam jejak, Sertifikasi kompetensi, serta Prestasi & hak cipta menggunakan DM Sans dan Cormorant Garamond. Teks, garis, dan tombol tidak saling menutupi.
- **AC02** · Lebar dokumen sama dengan viewport. Nav, tombol bagian, dan tautan footer berada dalam layar. Pemeriksaan mencakup Tab, fokus yang terlihat, Enter, dan perpindahan ke tujuan tautan.
- Manrope, Playfair Display, DM Sans, dan Cormorant Garamond dimuat dari hasil build lokal. Potret juga dimuat dari hasil build tanpa permintaan ke penyedia aset lain.
- Pemeriksaan kontras terhadap warna cahaya tertinggi pada latar sampul memberi rasio 5.24:1 untuk teks program studi dan 3.81:1 untuk nama keluarga berukuran besar.
- `npm ci`, `npm run check`, dan `npm run build` diuji pada Node.js 24.24.0. Bukti merge serta status GitHub Actions dapat dicatat setelah kartu ini diajukan sebagai pull request.
