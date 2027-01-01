# Verifikasi S04-T01

Basis kerja `master` pada `9f828b9b730fb016b0bc6f7f6463c4274cdff061`, hasil merge PR #26.

| Area | Pemeriksaan |
| --- | --- |
| Footer | Urutan identitas, navigasi, dan profil sesuai wireframe. Target Proyek, Riset, Rekam Jejak, dan Kembali ke atas dibuka dengan keyboard dan sentuhan. Tautan dan tombol dapat diakses dalam mode pengurangan gerak dan tanpa JavaScript. |
| Profil | GitHub dan YouTube memakai profil yang sudah digunakan. Instagram memakai URL profil tanpa parameter. Slug LinkedIn sesuai dengan profil yang terindeks. Halaman LinkedIn membatasi pemeriksaan HTTP langsung, sementara tujuan tautan di situs diuji sesuai URL yang diberikan. Logo diadaptasi sebagai ikon monokrom dari Simple Icons v11.15.0. |
| Unduhan | CV PDF A4 tiga halaman dari pemilik tersedia melalui tombol di header. Unduhan dari desktop dan HP menghasilkan `CV_Rizky_Bintang_Fadillah.pdf` dengan isi identik dengan PDF sumber. Berkas diminta setelah tombol dipilih. |
| Ketersediaan | Konfigurasi dengan hanya GitHub atau tanpa profil tetap dapat dinavigasi. Saat berkas CV dilepas dari sumber, build menghasilkan halaman tanpa tombol unduhan. |

Validasi dengan Node.js 24, `npm run check`, `npm run build`, dan Chromium pada lebar 1440, 768, 390, serta 320 px.
