# Demo Mie Ayam Bakso Pak Dodo

## Demo online

Buka [beranda pelanggan](https://miayam-bakso.vercel.app/) di HP dan [halaman pemilik](https://miayam-bakso.vercel.app/admin) di perangkat atau profil browser terpisah. Demo online menggunakan Supabase hosted dan dapat berjalan tanpa laptop pengembangan, WSL atau Docker.

Sebelum presentasi, cek status buka, indikator **Tersambung** di halaman pemilik dan nilai awal **Ringkasan** untuk hari ini (WIB). Pastikan QRIS hanya menampilkan QR simulasi yang tidak dapat ditagih. Pakai data fiktif. Setiap pesanan tersimpan di database demo. Jika pengaturan toko diubah saat latihan, catat dan pulihkan nilai sebelumnya.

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

Gunakan data fiktif dan **Simulasi pembayaran**. Jangan mengirim pesan atau uang. Catat nilai awal laporan bila demo sudah pernah dijalankan.

1. Di **Pengaturan**, simpan pin toko simulasi melalui **Profil dan lokasi** dengan lintang `-6.200000` dan bujur `106.816660`. Pilih **Buka manual**, aktifkan pengantaran, lalu simpan. Gunakan minimum dua porsi, biaya paper bowl Rp1.500 dan pembayaran tunai.
2. Di sesi pelanggan, pilih **Diantar**. Tambahkan Mi Ayam Bakso Urat dengan paper bowl, Bakso Jumbo tanpa mi dengan plastik, dan Teh Pucuk. Periksa subtotal Rp48.500.
3. Gunakan lokasi simulasi browser di `-6.184711, 106.816660` atau pindahkan pin secara manual. Konfirmasi dengan **Gunakan titik ini**. Pada radius sekitar 1,7 km, ongkir Rp8.000 dan total Rp56.500. Lengkapi data contoh, pilih COD dan buat pesanan. Catat nomor pesanan.
4. Di **Pesanan**, pilih **Mulai siapkan**, **Tandai siap**, lalu **Mulai antar**. Di **Kasir**, pilih **Bayar pesanan web**, cari nomor tadi, pilih **Uang pas** dan **Terima tunai**. Kembali ke pesanan yang sama dan pilih **Selesaikan**.
5. Di **Kasir**, buat transaksi **Bungkus** untuk dua Bakso Biasa tanpa mi dengan plastik. Total Rp32.000. Masukkan Rp50.000, periksa kembalian Rp18.000 dan simpan transaksi.
6. Di **Ringkasan**, pilih **Hari ini**. Untuk kedua transaksi pada hari WIB yang sama, omzet bertambah **Rp80.500**, ongkir Rp8.000, transaksi bertambah dua dan porsi makanan bertambah empat. Pada demo yang awalnya kosong, rata-rata Rp40.250.

Setelah latihan, nonaktifkan pengantaran sebelum mengosongkan pin simulasi, kembalikan **Ikuti jadwal** dan keluar dari akun pemilik. Hentikan Vite dengan Ctrl+C, lalu jalankan `.\npm-local.cmd run demo:stop`. Transaksi tersimpan di lingkungan yang dipulihkan. Arsip awal tetap utuh.
