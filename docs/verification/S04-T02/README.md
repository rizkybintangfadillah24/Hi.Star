# S04-T02 · Pemeriksaan portofolio

[Acuan pekerjaan #18](https://github.com/rizkybintangfadillah24/Hi.Star/issues/18) · Basis `8ade4c62223eef0411c6a7d83cc4369db3c37796` dari PR #27.

Wireframe v1.0 dipakai untuk komposisi, tipografi, tekstur, cahaya, galeri dan gerak. Konten mengikuti pilihan terakhir pemilik. Salinan HTML acuan dan berkas asli dari Drive tidak perlu disertakan dalam repositori.

## Menjalankan pemeriksaan

Gunakan Node.js 24, jalankan `npm ci`, `npm run check`, `npm run build`, lalu `npm run preview`. Buka URL yang ditampilkan. Coba 1440 × 900, 1024 × 820, 768 × 900, 390 × 812 dan 320 × 650 piksel. Ulangi pemeriksaan dengan keyboard, sentuhan, serta pengaturan pengurangan gerak.

| Bagian | Langkah dan hasil yang diharapkan |
| --- | --- |
| Incursion | Buka alamat utama pada sesi baru. Amati kilatan saat kontak, gelombang, pelepasan partikel dari sisi yang bertemu, nama lalu foto. Ulangi sambil menahan layar. Cek Lewati intro, Escape, muat ulang dan tautan langsung. |
| Sampul | Gerakkan kursor di kedua sisi foto, lalu keluar. Sorot berlawanan arah, bintang menjauh dan cahaya meredup. Cek ketiga menu, tautan profil dan unduhan CV. |
| Proyek dan keahlian | Gulir turun lalu kembali. SILAR dan DELTA tampak tanpa tab. Ukuran gambar tetap saat disorot. Cek kedua demo dan repo. Jeda dan lanjutkan deretan 14 logo. |
| Publikasi dan praktik | Periksa artikel IEEE, sertifikat Best Paper, Best Presenter dan Author, serta rincian Bab 3. Buka ketiga playlist dan tautan kanal. |
| Rekam jejak | Cek sembilan kegiatan dan tiga tahun. Hanya PKL menampilkan rentang bulan. Uji Putar cerita, tombol tiap kegiatan, gambar Smart Plant, demo, dan gulir balik. Seret tekstur planet dan Bima Sakti. Uji gulir tegak dari area planet. |
| Sertifikat | Periksa pantulan MTCNA dan dokumen yang dibuka. Buka galeri di halaman utama. Uji geser pendek, cepat dan berbalik arah, kontrol panah, pencarian dan setiap bukti dari galeri serta indeks. Cek pemulihan fokus, gulir dan kueri saat ditutup. |
| Prestasi dan footer | Buka empat entri. Penghargaan IC2IE digabung pada satu foto. Cek foto dan bukti TI Expo serta KREANOVA dan salinan terbatas surat SILAR. Periksa empat profil dan kembali ke atas. |

## Memelihara data

- Katalog saat revisi ini memuat 31 kursus dari tujuh penerbit. Setiap entri mempunyai satu dokumen dan satu gambar mini. Gunakan `src/data/courses.json` serta salinan WebP di `public/bukti/kursus/`. Gunakan ID unik dan tanggal sumber. Untuk penambahan tanpa bukti publik, `certificate: null` menampilkan teks di indeks saja. Nilai tersebut tidak menambah jumlah kartu.
- Tautan lama `/kursus/` membawa pengunjung ke `/#kursus-pelatihan`. Alamat yang memuat ID kursus dapat membuka kelompoknya langsung.
- Dokumen penuh baru diminta saat dibuka. Periksa kelayakan setiap salinan sebelum push karena isi `public/` akan dapat diakses. Pertahankan penyamaran MTCNA dan surat hak cipta.
- Catat hasil CI, URL PR dan SHA yang benar-benar diterima pada #18. Tinjau kembali tujuan eksternal yang memerlukan browser biasa. Deployment dilakukan pada S04-T03.
