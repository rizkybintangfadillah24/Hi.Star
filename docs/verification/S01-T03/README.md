# S01-T03 · Animasi Masuk Saat Halaman Digulir

Dasar pengujian memakai S01-T02 pada commit GitHub `62dee39`. Kartu kerja ada di [issue #4](https://github.com/rizkybintangfadillah24/Hi.Star/issues/4).

## Bukti visual

- [Desktop 1440 px, awal di atas dan akhir di bawah](desktop.webp).
- [HP 390 px, awal di kiri dan akhir di kanan](hp.webp).

## Hasil pengujian

| Kriteria | Skenario yang diperiksa |
| --- | --- |
| AC01 | Judul muncul lebih dulu, garis menyusul, lalu kartu pertama dan kedua masuk. Kedua kartu berjeda 75 ms ketika terlihat bersamaan di desktop. Di HP, DELTA menunggu sampai masuk layar. |
| AC02 | Setelah gulir cepat, gulir balik, atau tautan langsung ke DELTA, konten tetap terbaca. Kartu yang sudah terlihat tidak mengulang animasi. Posisi kartu tidak berubah dan animasi tidak menimpa transformasi 3D pada komponennya. |
| AC03 | Saat pengurangan gerak aktif atau JavaScript dinonaktifkan, judul, kartu, dan tautan langsung terbaca. |

Pengujian menggunakan Chromium untuk desktop, viewport sentuh 390 px, dan lebar 320 px untuk tampilan tanpa skrip. Tautan langsung juga diuji dengan keyboard. Node.js 24 menjalankan `npm ci`, `npm run check`, dan `npm run build`.

SILAR dan DELTA pada kartu ini merupakan contoh alur animasi. Tampilan final kedua proyek mengikuti S02-T01. Intro Incursion mengikuti S01-T04.
