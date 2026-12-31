# Hi.Star

Hi.Star adalah portofolio Rizky Bintang Fadillah. Proyek memakai Astro statis, TypeScript, dan CSS. Konten direncanakan berasal dari JSON lokal, dengan interaksi yang berjalan di browser. Rilis akan menggunakan Cloudflare Pages. [Keputusan arsitektur S01-T00](docs/architecture/S01-T00-keputusan-arsitektur.md)

## Menjalankan proyek

Gunakan **Node.js 24** dan **npm**. Berkas `.node-version` mencatat versi Node yang digunakan oleh GitHub Actions. Simpan `package-lock.json` di Git agar pemasangan dependensi dapat diulang.

Dari akar repositori, jalankan perintah berikut.

```shell
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Astro. Alamat bawaan adalah `http://localhost:4321`.

| Perintah | Kegunaan |
| --- | --- |
| `npm ci` | Memasang dependensi sesuai lockfile |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run check` | Memeriksa tipe pada berkas Astro dan TypeScript |
| `npm run build` | Menghasilkan berkas statis di `dist/` |
| `npm run preview` | Menyajikan hasil build untuk diperiksa secara lokal |

Untuk memeriksa perubahan sebelum push, jalankan `npm run check` dan `npm run build`. Setelah build berhasil, jalankan `npm run preview` bila ingin melihat hasil produksi secara lokal.

## Struktur fondasi

| Lokasi | Isi |
| --- | --- |
| `src/pages/index.astro` | Halaman awal untuk memeriksa fondasi Astro |
| `astro.config.mjs` | Konfigurasi build statis |
| `tsconfig.json` | Konfigurasi TypeScript dengan preset strict dari Astro |
| `.github/workflows/ci.yml` | Pemeriksaan pada pull request ke `master` |
| `docs/architecture/` | Catatan keputusan arsitektur |

Tambahkan komponen, gaya bersama, data, dan aset publik saat mengerjakan kartu yang menggunakannya. Simpan wireframe lengkap, dokumen mentah, dan kredensial di luar riwayat publik.

## Alur GitHub

1. Buat branch kerja dari `master` dan tautkan pekerjaannya ke issue terkait.
2. Commit perubahan dan push branch kerja, lalu buka pull request dengan `master` sebagai target.
3. Tinjau hasil `npm ci`, pemeriksaan tipe, dan build pada pull request sebelum menggabungkannya.

[Kartu S01-T01 · Issue #2](https://github.com/rizkybintangfadillah24/Hi.Star/issues/2) · [Papan Hi.Star](https://github.com/users/rizkybintangfadillah24/projects/1)

## Rilis

Cloudflare Pages direncanakan memakai `master` sebagai branch produksi, `npm run build` sebagai perintah build, dan `dist/` sebagai direktori hasil. Konfigurasi hosting, domain, serta pengujian alamat publik ditangani pada kartu S04-T03.
