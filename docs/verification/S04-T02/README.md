# S04-T02 · Pemeriksaan portofolio

[Acuan pekerjaan #18](https://github.com/rizkybintangfadillah24/Hi.Star/issues/18) · Basis `ef47383f830b1b5ef633a7860cbefbc0950dbdb3` dari PR #34.

Wireframe v1.0 dipakai untuk komposisi, tipografi, tekstur, cahaya, galeri dan gerak. Konten mengikuti pilihan terakhir pemilik. Salinan HTML acuan dan berkas asli dari Drive tidak perlu disertakan dalam repositori.

## Menjalankan pemeriksaan

Gunakan Node.js 24, jalankan `npm ci`, `npm run check`, `npm run build`, lalu `npm run preview`. Buka URL yang ditampilkan. Coba 1440 × 900, 1024 × 820, 768 × 900, 390 × 812 dan 320 × 650 piksel. Ulangi pemeriksaan dengan keyboard, sentuhan, serta pengaturan pengurangan gerak.

| Bagian | Langkah dan hasil yang diharapkan |
| --- | --- |
| Incursion | Buka alamat utama pada sesi baru. Amati kilatan saat kontak, gelombang, pelepasan partikel dari sisi yang bertemu, nama lalu foto. Ulangi sambil menahan layar. Cek Lewati intro, Escape, muat ulang dan tautan langsung. |
| Sampul | Gerakkan kursor di kedua sisi foto, lalu keluar. Sorot berlawanan arah, bintang menjauh dan cahaya meredup. Cek menu desktop dan HP, tautan profil dan unduhan CV. |
| Proyek dan keahlian | Gulir turun lalu kembali. SILAR dan DELTA tampak tanpa tab. Ukuran gambar tetap saat disorot. Cek kedua demo dan repo. Buka semua keahlian dan periksa pengelompokan logo. |
| Tentang saya dan GitHub | Periksa narasi riset log server. Gulir perlahan ke kalender. Saat sebagian besar grafik terlihat, sorotan berurutan dimulai dari kolom yang terlihat di kiri. Coba tombol panah dan tautan profil. |
| Publikasi dan praktik | Periksa artikel IEEE, sertifikat Best Paper, Best Presenter dan Author, serta rincian Bab 3. Buka ketiga playlist dan tautan kanal. |
| Rekam jejak | Cek sembilan kegiatan dan tiga tahun. Hanya PKL menampilkan rentang bulan. Uji Putar cerita, tombol tiap kegiatan, gambar Smart Plant, demo, dan gulir balik. Seret tekstur planet dan Bima Sakti. Uji gulir tegak dari area planet. |
| Portal | Berhenti ketika membaca Rekam Jejak. Gulir sampai petunjuk meminta guliran berikutnya, lalu tunggu. Portal tetap terbuka. Gerakkan kursor ke dua sisi. Pastikan inti bulat dan terpusat, dengan sorot yang bergerak. Uji guliran baru, klik inti, menu Awards, Escape dan Lewati animasi. |
| Halaman Awards | Masuk ke `/awards/` dan periksa peralihan cahaya ke tiga kartu Prestasi. Sorot kartu untuk memeriksa kemiringan dan kilau. Buka IC2IE, Kompetensi, Kursus, dan Hak cipta. Uji pencarian Digital Marketing dan hasil kosong. Buka bukti, periksa tombol panah dalam koleksi, tekan Escape dan cek pemulihan fokus. |
| Prestasi dan footer | Cek foto gabungan IC2IE, foto dan bukti TI Expo serta KREANOVA, dan salinan terbatas surat SILAR. Di akhir halaman tunggu sampai guliran berhenti. Gulir lagi untuk menuju Kontak atau pilih tautan Rekam Jejak. Periksa tautan kategori di footer beranda. |
| Aksesibilitas | Aktifkan pengurangan gerak. Portal tetap menyediakan tautan biasa dan guliran tidak memicu perpindahan otomatis. Jika WebGL tidak tersedia, periksa gambar cadangan dan akses ke Awards. |

## Memelihara data

- Katalog saat revisi ini memuat 31 kursus dari tujuh penerbit. Setiap entri mempunyai satu dokumen dan satu gambar mini. Gunakan `src/data/courses.json` serta salinan WebP di `public/bukti/kursus/`. Gunakan ID unik dan tanggal sumber. Tambahkan dokumen publik dan gambar mini sebelum memasukkan entri baru.
- Tautan lama `/kursus/` membawa pengunjung ke `/awards/#kursus`. Tautan `/#kursus-pelatihan` juga tetap didukung. Alamat yang memuat ID kursus dapat membuka kelompoknya langsung.
- Dokumen penuh baru diminta saat dibuka. Periksa kelayakan setiap salinan sebelum push karena isi `public/` akan dapat diakses. Pertahankan penyamaran MTCNA dan surat hak cipta.
- Catat hasil CI, URL PR dan SHA yang benar-benar diterima pada #18. Tinjau kembali tujuan eksternal yang memerlukan browser biasa. Deployment dilakukan pada S04-T03.
