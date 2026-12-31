# S01-T00 – Keputusan Arsitektur Hi.Star

**Status** · Keputusan arsitektur disetujui pada 31 Desember 2026.  
**Acuan** · Wireframe v1.0 dan Kanban v1.2  
**Kartu berikutnya** · S01-T01 pada issue #2.

[Issue #1](https://github.com/rizkybintangfadillah24/Hi.Star/issues/1) · [Issue #2](https://github.com/rizkybintangfadillah24/Hi.Star/issues/2) · [Papan Hi.Star](https://github.com/users/rizkybintangfadillah24/projects/1)

## Tujuan

Membangun portofolio satu halaman yang responsif, tetap terbaca saat skrip gagal, dan bisa diperbarui lewat Git ketika ada kursus, sertifikat, atau dokumentasi baru. Interaksi pada wireframe berjalan di browser. SILAR, DELTA, IEEE Xplore, dan YouTube tetap menjadi tujuan tautan.

## Pilihan arsitektur

| Pilihan | Kelebihan | Konsekuensi |
| --- | --- | --- |
| HTML, CSS, dan JavaScript langsung | Cepat dimulai. Semua interaksi wireframe dapat dibuat dengan API browser. | Pemisahan bagian, penggunaan ulang tampilan, serta validasi data perlu dirancang sendiri. |
| **Astro statis + TypeScript + CSS** | Memisahkan bagian halaman ke komponen. HTML dihasilkan saat build. Skrip browser dapat dipusatkan pada bagian yang perlu interaksi. | Membutuhkan Node.js, pengelola paket, dan proses build. Setiap pembaruan konten perlu build ulang. |
| Vue + Vite | Pola komponennya sudah dikenal dari SILAR. Nyaman untuk antarmuka dengan banyak data yang berubah saat digunakan. | Pada pola Vue yang dirender di browser, perlu menentukan bagaimana konten utama tetap tersedia sebelum skrip berjalan. |

**Keputusan** · Hi.Star memakai Astro statis, TypeScript, CSS per komponen, dan konten JSON lokal yang divalidasi saat build. Cloudflare Pages Free menjadi layanan hosting dan deployment. GitHub menyimpan riwayat kode serta kartu. Pemeriksaan otomatis di GitHub Actions dibahas pada S01-T01. Seluruh fitur yang disepakati dapat berjalan tanpa server aplikasi, database, atau VPS. Kebutuhan akun, panel admin, atau penyimpanan pesan dapat memicu peninjauan arsitektur.

Dasar pemilihan · Sebagian besar isi Hi.Star adalah teks, gambar, dan tautan. Pencarian kursus, pembesaran sertifikat, serta animasi dapat berjalan di browser dengan data yang sudah disiapkan saat build. Koordinasi konten lewat Git juga memberi riwayat perubahan yang dapat ditelusuri.

## Pembagian HTML dan interaksi

| Bagian | Tersedia dari HTML hasil build | Tambahan saat skrip berjalan |
| --- | --- | --- |
| Sampul dan navigasi | Nama, program studi, kampus, potret dan tautan antarbagian | Cahaya mengikuti posisi kursor dan partikel merespons interaksi |
| SILAR, DELTA, riset, praktik dan footer | Deskripsi, thumbnail, serta tautan yang sudah diverifikasi | Animasi masuk saat tiap elemen memasuki layar dan pantulan pada kartu yang mendukungnya |
| Rekam jejak | Seluruh entri, judul tahun, dan gambar yang tersedia | Penanda dan gambar aktif mengikuti guliran. Canvas 2D menggambar planet serta latar interaktif |
| Sertifikasi dan kursus | Daftar yang dapat dibaca serta tautan langsung untuk bukti yang sudah disetujui | Pencarian dan filter metadata, kelenturan kartu, serta pembesaran bukti dalam dialog |

CSS menangani transisi, kilau, dan animasi masuk sederhana. TypeScript memakai IntersectionObserver untuk mendeteksi elemen yang memasuki layar. Terapkan gaya awal yang tetap terlihat, lalu aktifkan animasi setelah skrip siap. Hormati preferensi pengurangan gerak dan hentikan pembaruan Canvas saat keluar layar. Perilaku untuk sentuhan dan keyboard ditinjau di kartu implementasi masing-masing.

## Contoh pembaruan satu kursus

Skenario ini memakai entri contoh untuk menelusuri alur, dengan nama berkas `src/data/courses.json` sebagai usulan untuk S01-T05.

```json
{
  "id": "contoh-dasar-jaringan-2026",
  "title": "Dasar Jaringan (Contoh)",
  "provider": "Penyelenggara Contoh",
  "completedOn": "2026-12-10",
  "certificate": null
}
```

1. **Tambah data.** Masukkan entri melalui branch terkait. Cek bahwa ID unik, judul dan penyelenggara terisi, serta format tanggal sesuai. Tanggal yang baru diketahui tahunnya dapat memakai tahun saja dengan format yang disepakati di S01-T05.
2. **Periksa hasil build.** Entri baru harus muncul pada daftar HTML dan indeks pencarian yang dibuat dari data yang sama. Pencarian berdasarkan judul atau penyelenggara menemukan entri. Jika bukti kosong, tampilan menunjukkan informasi kursus tanpa aksi membuka sertifikat.
3. **Tambahkan bukti jika tersedia.** Simpan salinan yang telah ditinjau di jalur publik. Isi rujukan gambar mini dan dokumen di JSON. Validasi memastikan kedua berkas ada. Cek bahwa dokumen penuh baru diminta ketika pengunjung membukanya.
4. **Tinjau dan terbitkan.** Buat commit serta pull request yang tertaut ke issue. Setelah pemeriksaan lulus dan perubahan masuk ke branch produksi, Cloudflare Pages membangun serta menerbitkan versi terbaru melalui integrasi GitHub. Periksa kembali katalog di alamat publik.

| Skenario penerimaan data | Hasil yang diharapkan |
| --- | --- |
| Tambah satu kursus tanpa bukti | Kursus tampil dan dapat dicari. Jumlah kursus bertambah satu. Jumlah bukti tersedia tetap. |
| Tambah bukti publik untuk kursus itu | Jumlah kursus tetap. Jumlah bukti bertambah satu. Dialog membuka dokumen yang tepat. |
| Gunakan ulang ID atau rujuk bukti yang hilang | Validasi build gagal dan menyebut entri serta kolom yang perlu diperbaiki. |

Jejak data contoh diperiksa melalui simulasi metadata. Pencarian judul dan penerbit, hasil kosong, jumlah bukti, serta penolakan ID ganda dan rujukan dokumen yang hilang menghasilkan perilaku yang diharapkan. Pemeriksaan ini menjadi acuan saat komponen Astro dan validasi build dikerjakan.

## Aset dan hosting

| Lokasi | Isi |
| --- | --- |
| Repositori publik atau hasil build | Kode, metadata publik, ikon, font yang boleh digunakan, thumbnail, potret pilihan dan salinan dokumen yang telah disetujui untuk tayang |
| Arsip pribadi | Wireframe lengkap, sertifikat dan foto mentah, rekap sumber, serta CV yang belum disetujui untuk publik |

### Deployment dengan Cloudflare Pages

| Pengaturan | Keputusan |
| --- | --- |
| Sumber kode | Repositori `rizkybintangfadillah24/Hi.Star` melalui integrasi GitHub Cloudflare Pages |
| Build | `npm run build` dari akar repositori. Cloudflare Pages menerbitkan isi folder `dist/`. |
| Branch produksi | `master`, sesuai keputusan S01-T01. Buka pull request dengan `master` sebagai target. Cloudflare Pages akan menggunakan branch ini saat rilis. |
| Pemeriksaan pull request | GitHub Actions direncanakan untuk memeriksa tipe, konten, dan build. Cloudflare Pages menangani deployment. |
| Alamat uji | Alamat `*.pages.dev` yang diberikan Cloudflare setelah proyek dibuat |
| Domain rilis | Domain `.my.id` dipilih kemudian. Untuk alamat utama, daftarkan domain di Cloudflare, arahkan nameserver di registrar, dan tambahkan domain ke Cloudflare Pages. Gunakan HTTPS yang disediakan Cloudflare, lalu uji situs serta asetnya di domain tersebut. |

Cloudflare Pages Free mendukung 500 build per bulan dan batas 25 MiB per berkas. Berkas statis dilayani tanpa biaya permintaan. Periksa ukuran gambar dan dokumen publik saat menerapkan S01-T05. Pembelian dan perpanjangan domain menjadi biaya terpisah.

S01-T01 menyiapkan fondasi repositori dan pemeriksaan otomatis. Aktivasi Pages, pengaturan DNS, dan pengujian URL publik dilakukan saat rilis pada S04-T03.

## Kriteria penerimaan issue #1

| Kriteria | Bukti | Status |
| --- | --- | --- |
| AC01 · Pilihan teknologi dan hosting | Keputusan Astro statis, TypeScript, CSS, JSON lokal, serta Cloudflare Pages Free | Disetujui |
| AC02 · Alur pembaruan konten | Contoh entri JSON, langkah pemeriksaan, dan skenario penerimaan | Alur terdokumentasi. Uji implementasi pada S01-T05 dan S03-T04 |
| AC03 · Keputusan dapat ditinjau dari kartu | Tautkan dokumen ini atau commit yang memuatnya sebagai bukti di issue #1. | Menunggu pencatatan oleh pemilik repositori |

## Rujukan

- [Komponen Astro](https://docs.astro.build/en/basics/astro-components/)
- [Skrip browser dan TypeScript di Astro](https://docs.astro.build/en/guides/client-side-scripts/)
- [Koleksi konten Astro](https://docs.astro.build/en/guides/content-collections/)
- [Perintah build dan folder keluaran Astro di Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/#framework-presets)
- [Integrasi Git untuk Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Batas penggunaan Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)
- [Biaya permintaan aset statis](https://developers.cloudflare.com/pages/functions/pricing/#static-asset-requests)
- [Domain kustom Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Sertifikat Universal SSL Cloudflare](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/enable-universal-ssl/)
