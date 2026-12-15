# Demo Mie Ayam Bakso Pak Dodo

## Demo online

Buka [beranda pelanggan](https://miayam-bakso.vercel.app/) di HP dan [halaman pemilik](https://miayam-bakso.vercel.app/admin) di perangkat atau profil browser terpisah. Demo online menggunakan Supabase hosted dan dapat berjalan tanpa laptop pengembangan, WSL atau Docker.

Sebelum presentasi, cek status buka, indikator **Tersambung** di halaman pemilik dan nilai awal **Ringkasan** untuk hari ini (WIB). Pastikan QRIS hanya menampilkan QR simulasi yang tidak dapat ditagih. Pakai data fiktif. Setiap pesanan tersimpan di database demo. Jika pengaturan toko diubah saat latihan, catat dan pulihkan nilai sebelumnya.

## Alur presentasi lima menit

Gunakan [PowerPoint dengan catatan pembicara](docs/Presentasi-Pak-Dodo.pptx) atau unduh [PDF](docs/Presentasi-Pak-Dodo.pdf) sebelum acara. Gambar aplikasi di slide menggunakan data simulasi. Angka dapat berbeda dari kondisi toko saat ini.

| Waktu | Demonstrasi | Hal yang perlu terlihat |
| --- | --- | --- |
| 0–1 menit | Buka **Lihat Menu** dan pilih **Ambil sendiri**. | Pelanggan bisa menjelajahi menu tanpa akun. |
| 1–2 menit | Tambahkan Bakso Urat dengan mi kuning dan bihun. Di keranjang pilih **Tambah dengan isian berbeda**, lalu **Tanpa mi**. | Kedua porsi muncul terpisah. |
| 2–3 menit | Pilih **Diantar** bila tersedia. Tunjukkan pilihan titik manual dan perubahan ongkir. Hentikan sebelum membuat pesanan. | Memindahkan pin membatalkan konfirmasi tarif sebelumnya. Gunakan contoh slide 3 jika toko tutup. |
| 3–4 menit | Tunjukkan kasir simulasi pada slide 4. Jelaskan pilihan **Bayar pesanan web**. | Draf kasir tetap ada ketika pesanan baru masuk. Pembayaran web memperbarui pesanan asal. |
| 4–5 menit | Buka slide 5 dan bandingkan dengan perhitungan berikut. Gunakan slide 6–7 saat membahas arsitektur dan hasil uji. | Ongkir dan kembalian terpisah dari omzet. |

**Contoh U12.** Tagihan web Rp56.500 memuat ongkir Rp8.000. Penjualan web Rp48.500 ditambah transaksi kasir Rp32.000 menghasilkan omzet Rp80.500. Dua transaksi selesai dan lunas pada hari WIB yang sama memberi rata-rata Rp40.250 jika hanya ada dua transaksi tersebut. Empat porsi makanan terjual. Minuman menambah penjualan tanpa menambah jumlah porsi makanan.

## Saat demonstrasi langsung

- Gunakan profil browser khusus. Jangan memproyeksikan proses login, kontak, riwayat pribadi, tautan status, QR atau isi dashboard layanan. Setelah selesai, keluar dari akun pemilik dan bersihkan draf.
- Untuk latihan transaksi penuh, gunakan lingkungan uji tersendiri. Catat angka awal, buka **Kasir** dan buat draf. Dari perangkat pelanggan, pesan menu simulasi. Pastikan penghitung pemilik bertambah tanpa memuat ulang. Cek draf setelah berpindah tab, lalu selesaikan pesanan dan bandingkan selisih laporan pada hari WIB yang sama.
- Jika koneksi terputus setelah checkout, gunakan opsi coba lagi di tab yang sama. Sistem memakai kembali ID permintaan untuk mencegah transaksi ganda. Jika layanan tidak tersedia, buka PDF dan tunjukkan contoh sampai laporan.
- Bila ditanya tentang perlindungan data, jelaskan bahwa nomor pesanan saja tidak membuka status. Akses tamu perlu token privat. Akun pemilik juga memerlukan keanggotaan aktif. Lihat [hasil verifikasi](docs/VERIFIKASI.md) untuk batas pengujian.

## Lingkungan lokal yang diarsipkan

Versi 0.1.0 selesai diuji secara lokal pada 15 Desember 2026. Lihat [hasil U01–U38](TASKS.md#catatan-sesi). Layanan WSL sudah dihentikan dan distribusi lokal dihapus. Langkah pemulihan berikut hanya untuk salinan lama di komputer asal.

## Memeriksa cadangan

Arsip `.tools/cadangan/PakDodo-F4.tar.gz.dpapi` berisi data dan akses privat kedua lingkungan. Git mengabaikan arsip ini. Simpan bersama profil Windows yang membuatnya. Salinan repositori saja tidak memuat database. Jangan bagikan arsip atau hapus profil Windows yang dipakai untuk dekripsi.

Dari folder proyek, gunakan PowerShell 7.2 atau lebih baru dengan akun Windows yang sama. Perintah berikut memeriksa dekripsi dan SHA-256 tanpa memasang WSL.

```powershell
pwsh -NoProfile -File .\scripts\arsip-wsl.ps1 -Aksi Periksa
```

Hasil yang diharapkan adalah SHA-256 cocok untuk 1.757.818.880 byte. Uji impor ke distribusi sementara berhasil sebelum pembersihan. Kedua login pemilik berhasil, dengan 9 produk per lingkungan, 0 pesanan demo dan 65 pesanan uji.

## Menjalankan kembali demo

1. Bila ingin mengaktifkan kembali backend, selesaikan restart Windows dan pasang kembali WSL 2 beserta kernel sesuai [panduan Microsoft](https://learn.microsoft.com/en-us/windows/wsl/install-manual). Arsip sudah memuat distribusi Linux proyek. Docker tidak diperlukan.
2. Pastikan nama `PakDodo-F4` dan folder `.tools/wsl-f4/distro` belum digunakan. Pulihkan satu kali dari akar proyek.

   ```powershell
   pwsh -NoProfile -File .\scripts\arsip-wsl.ps1 -Aksi Pulihkan
   ```

3. Gunakan Node lokal dan konfigurasi `.env.development.local` yang dipertahankan di komputer ini. Login memerlukan URL lokal dan kunci publik sesuai [.env.example](.env.example). Bila dependensi belum ada, jalankan `.\npm-local.cmd ci`.

   ```powershell
   .\npm-local.cmd run demo:start
   .\npm-local.cmd run dev
   ```

4. Di terminal interaktif kedua yang tidak direkam atau dibagikan, jalankan `.\npm-local.cmd run demo:akses`. Tutup tampilan akses dengan Enter. Buka alamat yang diberikan Vite, biasanya [beranda](http://localhost:5173/), dan [halaman pemilik](http://localhost:5173/admin) di profil browser terpisah.

## Latihan U12

Khusus lingkungan lokal lama yang dipulihkan. Jangan mengganti pin, jam operasional atau metode bayar pada toko hosted untuk mengikuti latihan ini.

Gunakan data fiktif dan **Simulasi pembayaran**. Jangan mengirim pesan atau uang. Catat nilai awal laporan bila demo sudah pernah dijalankan.

1. Di **Pengaturan**, simpan pin toko simulasi melalui **Profil dan lokasi** dengan lintang `-6.200000` dan bujur `106.816660`. Pilih **Buka manual**, aktifkan pengantaran, lalu simpan. Gunakan minimum dua porsi, biaya paper bowl Rp1.500 dan pembayaran tunai.
2. Di sesi pelanggan, pilih **Diantar**. Tambahkan Mi Ayam Bakso Urat dengan paper bowl, Bakso Jumbo tanpa mi dengan plastik, dan Teh Pucuk. Periksa subtotal Rp48.500.
3. Gunakan lokasi simulasi browser di `-6.184711, 106.816660` atau pindahkan pin secara manual. Konfirmasi dengan **Gunakan titik ini**. Pada radius sekitar 1,7 km, ongkir Rp8.000 dan total Rp56.500. Lengkapi data contoh, pilih COD dan buat pesanan. Catat nomor pesanan.
4. Di **Pesanan**, pilih **Mulai siapkan**, **Tandai siap**, lalu **Mulai antar**. Di **Kasir**, pilih **Bayar pesanan web**, cari nomor tadi, pilih **Uang pas** dan **Terima tunai**. Kembali ke pesanan yang sama dan pilih **Selesaikan**.
5. Di **Kasir**, buat transaksi **Bungkus** untuk dua Bakso Biasa tanpa mi dengan plastik. Total Rp32.000. Masukkan Rp50.000, periksa kembalian Rp18.000 dan simpan transaksi.
6. Di **Ringkasan**, pilih **Hari ini**. Untuk kedua transaksi pada hari WIB yang sama, omzet bertambah **Rp80.500**, ongkir Rp8.000, transaksi bertambah dua dan porsi makanan bertambah empat. Pada demo yang awalnya kosong, rata-rata Rp40.250.

Setelah latihan, nonaktifkan pengantaran sebelum mengosongkan pin simulasi, kembalikan **Ikuti jadwal** dan keluar dari akun pemilik. Hentikan Vite dengan Ctrl+C, lalu jalankan `.\npm-local.cmd run demo:stop`. Transaksi tersimpan di lingkungan yang dipulihkan. Arsip awal tetap utuh.
