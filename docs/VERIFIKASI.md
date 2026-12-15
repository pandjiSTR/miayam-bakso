# Laporan pengujian Mie Ayam Bakso Pak Dodo

**16 Desember 2026 · PRD v1.4 · [Demo Vercel](https://miayam-bakso.vercel.app/)**

Aplikasi diuji untuk demonstrasi akademik dengan **Simulasi pembayaran**. Angka 38 menghitung skenario penerimaan. Angka 31 menghitung tes otomatis pada versi terbaru. Sebagian perilaku tercakup pada kedua kelompok.

## Bukti menurut lingkungan

| Tahap | Lingkungan dan waktu | Hasil |
| --- | --- | --- |
| F9 | Aplikasi dan Supabase lokal, 15 Desember | Seluruh 38 skenario penerimaan lulus pada versi 0.1.0. Peta dan GPS menggunakan data simulasi. Tautan WhatsApp diperiksa tanpa mengirim pesan. |
| F10 | Node 24, PostgreSQL 17 sementara dan Chromium terisolasi, 16 Desember | ESLint, 31/31 tes, pemeriksaan tipe, build dan pengujian SQL dengan 12 migrasi lulus. Uji antarmuka pemilik memakai Auth, API dan Realtime simulasi. |
| F11 | [Kode aplikasi a9e2e4f](https://github.com/pandjiSTR/miayam-bakso/commit/a9e2e4faece1681759974368f662667c88326118), Vercel dan Supabase hosted, 16 Desember | 26/26 berkas identik dengan build lokal, 12 rute memuat aplikasi dan 5 lebar layar lulus. Pemeriksaan ini tidak membuat pesanan atau memakai akun pemilik asli. |

## Penerimaan lokal F9

| Lingkup | ID skenario yang lulus | Cara memeriksa |
| --- | --- | --- |
| Antarmuka dan transaksi | U01–U03, U05–U06, U08–U12, U14–U30 | Browser pelanggan dan pemilik, termasuk simulasi koneksi terputus, kasir dan perubahan status |
| Aturan bisnis dan integritas | U04, U07, U12, U13, U29, U31, U35, U37, U38 | PostgreSQL sementara, termasuk batas jarak, waktu WIB, kegagalan transaksi dan pengulangan data awal |
| Hak akses dan transaksi serentak | U14, U32–U36 | API lokal, Auth, RLS dan Realtime. Pada U36 dua tab menghasilkan satu penyelesaian, satu respons berhasil dan satu konflik. |

ID dapat muncul di lebih dari satu baris. [PRD §9](../PRD.md) merinci hasil yang diharapkan dan [TASKS.md](../TASKS.md#catatan-sesi) mencatat metode tiap sesi. Lingkungan F9 sudah diarsipkan.

## Regresi antarmuka F10 dan pemeriksaan publik F11

| Pemeriksaan | Hasil yang diamati |
| --- | --- |
| Layar pelanggan dan login | Playwright MCP pada 360, 390, 768, 1280 dan 1440 px. Sembilan produk, logo toko, navigasi menu dan dialog detail tampil. Escape mengembalikan fokus. Tidak ditemukan luapan horizontal, tombol atau tautan terlihat di bawah 44 px pada layar yang diperiksa, galat halaman maupun galat konsol. |
| Keranjang dan akses | Di Vercel pada 390 px, dua Bakso Urat dengan isian berbeda tetap dua baris. Info Toko dan riwayat kosong tampil. Kelima rute pemilik menampilkan login untuk tamu. |
| Koneksi dan draf | Di Chromium lokal, kejadian pesanan simulasi pada 390 px menaikkan penghitung. Draf kasir tetap ada setelah berpindah tab. Keadaan kosong, gagal dan coba lagi juga diperiksa secara lokal. |
| Pengantaran | Pada API hosted, dua porsi makanan di sekitar 1,7 km menghasilkan Rp8.000. Satu porsi di jarak yang sama dan dua porsi di sekitar 4,1 km masing-masing ditolak dengan HTTP 409. |
| Privasi | HTTP beralih ke HTTPS. HSTS aktif. Rute status privat mengembalikan `no-referrer` dan `private, no-store`. Tanpa sesi pemilik atau token tamu, akses daftar pesanan dan status pribadi ditolak dengan HTTP 403. Pendaftaran umum nonaktif. Pemindaian build tidak menemukan pola kunci server, token privat atau kunci GitHub. |

## Mengulang pemeriksaan

Dari akar proyek setelah [menyiapkan konfigurasi](../README.md), jalankan perintah berikut. Pengujian database memerlukan PowerShell 7.2+ dan PostgreSQL 17 serta menggunakan klaster sementara tersendiri.

```sh
npm run lint
npm test
npm run build
npm run test:db
```

Build mencakup pemeriksaan tipe. Untuk memakai konfigurasi `.env.hosted.local` saat membangun, jalankan `npm run build -- --mode hosted`. Pengujian SQL tidak memerlukan kredensial hosted. Jangan menjalankan bootstrap pengujian di database demo.

## Batas hasil dan persiapan acara

Pemeriksaan publik hanya mencakup akses tamu dan kondisi tanpa sesi. Riwayat uji hosted sebelumnya mencatat satu pesanan Mi Ayam Rp13.000 sampai **Selesai** dan **Lunas**. Kemunculan otomatis di akun pemilik dan selisih Ringkasan di produksi masih perlu diamati langsung.

Sebelum acara, cek lokasi dan peta di HP fisik, koneksi pemilik, kuota layanan serta QR simulasi yang tidak dapat ditagih. Jadwal dan metode pembayaran mengikuti konfigurasi pemilik saat itu. [Panduan demo](../DEMO.md) memuat alur tanpa transaksi baru dan alternatif saat layanan tidak tersedia.
