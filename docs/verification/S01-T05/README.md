# S01-T05 · Struktur Data Lokal dan Pemuatan Sertifikat

Dasar pengujian memakai fondasi S01-T01 pada commit GitHub `65b716e`. Kartu kerja ada di [issue #6](https://github.com/rizkybintangfadillah24/Hi.Star/issues/6).

## Memperbarui isi

- Tambahkan entri ke JSON yang sesuai di `src/data/`. Validasi saat build memeriksa ID lintas berkas, kolom wajib, format tanggal, URL, dan keberadaan aset.
- Gunakan `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, atau `null` sesuai tingkat kepastian tanggal.
- Untuk kursus atau sertifikasi kompetensi, gunakan `"certificate": null` sampai salinan yang boleh tayang tersedia.
- Salin bukti yang sudah disetujui ke `public/bukti/`. Referensikan dokumen sebagai contoh di bawah ini. Gambar kecil opsional. Simpan dokumen privat di luar `public/`. Build menolak isi `public/bukti/` yang tidak terdaftar sebagai bukti publik di data.

```json
{
  "status": "public",
  "document": "/bukti/contoh-kursus.pdf",
  "thumbnail": "/bukti/contoh-kursus.webp"
}
```

Buka `/kursus/` untuk memeriksa judul, penyelenggara, pencarian, dan pemuatan bukti. Jalur ini memakai `noindex` selama tahap fondasi. Galeri lengkap dan rekonsiliasi semua kursus mengikuti S03-T04.

## Hasil pengujian

| Kriteria | Skenario yang diperiksa |
| --- | --- |
| AC01 | Sepuluh metadata kursus dari wireframe tampil. Entri tambahan muncul cukup dengan mengubah JSON. Pencarian judul dan penyelenggara berjalan dari metadata lokal. Builder menolak rujukan berkas yang hilang. Validator juga menolak ID ganda, tanggal semu, URL tidak valid, dan jalur bukti yang tidak sah. |
| AC02 | Entri tanpa bukti tampil tanpa tautan sertifikat. Replika build menolak status privat, symlink, dan dokumen yang tidak terdaftar. Berkas uji di `private/` tidak ada di `dist/`. |
| AC03 | Sebelum interaksi, browser hanya meminta gambar kecil dari fixture. PDF dan gambar ukuran penuh diminta masing-masing setelah tautan terkait dipilih. Menutup dialog melepas penampil dan mengembalikan fokus. Daftar serta tautan asli tetap tersedia tanpa JavaScript. |

Uji pemuatan memakai satu PDF dan satu gambar sintetis pada salinan lokal. ZIP berisi metadata contoh tanpa salinan sertifikat. `npm ci`, `npm run check`, dan `npm run build` dijalankan dengan Node.js 24.
