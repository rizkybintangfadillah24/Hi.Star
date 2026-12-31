# S01-T04 · Sampul interaktif dan transisi ke proyek

Dasar pengerjaan adalah commit `edcf261` pada `master`, dengan wireframe v1.0 dan urutan Incursion yang disetujui. Kartu kerja ada di [issue #5](https://github.com/rizkybintangfadillah24/Hi.Star/issues/5).

- [Urutan Incursion di desktop](incursion.webp) memperlihatkan gelombang, permukaan yang terurai, partikel yang bergerak, dan nama yang terbentuk.
- [Sampul desktop dan HP](sampul.webp) memperlihatkan susunan potret dan teks setelah intro berakhir.

## Perilaku

Intro diputar pada kunjungan awal dalam satu sesi. Permukaan berubah dari titik kontak menuju sisi belakang setelah kilatan dan gelombang. Waktu lepas partikel diturunkan dari piksel yang sama dengan permukaan yang memudar. Partikel lepas perlahan, lalu jalurnya berbelok menuju huruf dan posisi bintang. Setelah nama terbentuk, potret masuk dan bintang mengikuti interaksi pada sampul.

Tombol **Lewati intro** dan Escape menyelesaikan intro. Kunjungan dengan tautan bagian, preferensi pengurangan gerak, dan browser tanpa JavaScript langsung memperlihatkan sampul. Link **Unduh CV** muncul jika data kontak memuat entri `cv` dengan URL yang sudah disetujui. Riset dan Praktik memakai data publik T05 sampai bagian lengkap dikerjakan.

## Verifikasi

| Cakupan | Pemeriksaan |
| --- | --- |
| AC01 | Nama, identitas kampus, potret dan navigasi pada desktop dan HP. Ejaan mengikuti wireframe. |
| AC02 | Cahaya bergerak ke sisi berlawanan, kembali redup setelah pointer meninggalkan sampul, dan ujung sampul menyatu dengan warna bagian proyek. |
| AC03 | Navigasi ke Proyek, Riset, dan Praktik, kontrol lewati intro, respons sentuhan, pengurangan gerak, serta sampul tanpa JavaScript. |
| Incursion | Kedua permukaan tetap utuh saat gelombang muncul. Bagian depan terurai lebih dulu, disusul bagian tengah dan belakang. Nama sudah utuh saat potret masih belum muncul. |
| Build | `npm ci`, `npm run check`, dan `npm run build` pada Node.js 24. |
