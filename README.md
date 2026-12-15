# Mie Ayam Bakso Pak Dodo

Proyek akademik pemesanan makanan untuk satu warung. Pelanggan dapat memesan tanpa akun. Pemilik mengelola pesanan, kasir, produk dan laporan. Semua pembayaran disimulasikan.

## Menjalankan aplikasi

Untuk proyek Supabase baru, ikuti [panduan dashboard Supabase](SUPABASE.md). Panduan ini menyiapkan database, akun pemilik, Edge Function dan konfigurasi frontend tanpa WSL atau Docker.

Gunakan Node.js 24 dan npm 11. Dari akar repositori, jalankan `npm ci`. Untuk menghubungkan frontend ke backend yang sudah disiapkan, salin [.env.example](.env.example) menjadi `.env.development.local`, lalu isi URL Supabase dan kunci **publishable**. Simpan kunci server hanya di server.

Jalankan `npm run dev` dan buka alamat yang ditampilkan Vite. Halaman pemilik berada di `/admin`. Katalog, transaksi dan login membutuhkan Supabase aktif dengan [migrasi](supabase/migrations), [data awal](supabase/seed.sql) dan [fungsi warung](supabase/functions/warung/index.ts).

## Pemeriksaan

Jalankan `npm run lint`, `npm test` dan `npm run build`. Build mencakup pemeriksaan tipe. Pengujian database lokal melalui `npm run test:db` memerlukan PowerShell 7 dan PostgreSQL 17.

## Dokumentasi

- [Spesifikasi dan skenario penerimaan](PRD.md)
- [Keputusan teknis](IMPLEMENTATION_PLAN.md)
- [Hasil verifikasi serta status layanan](TASKS.md)
- [Pemulihan lingkungan lokal dan latihan demo](DEMO.md)
