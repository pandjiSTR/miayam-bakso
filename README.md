# Mie Ayam Bakso Pak Dodo

Proyek akademik pemesanan makanan untuk satu warung. Pelanggan dapat memesan tanpa akun. Pemilik mengelola pesanan, kasir, produk dan laporan. Semua metode berlabel **Simulasi pembayaran**. Gunakan data contoh dan jangan mengirim uang.

[Pesan sebagai tamu](https://miayam-bakso.vercel.app/) · [Masuk sebagai pemilik](https://miayam-bakso.vercel.app/admin) · [Panduan demo](DEMO.md) · [Presentasi PowerPoint](docs/Presentasi-Pak-Dodo.pptx) · [Salinan PDF](docs/Presentasi-Pak-Dodo.pdf)

## Alur aplikasi

- **Pelanggan** memilih Di tempat, Ambil sendiri atau Diantar, mengatur isian dan kemasan per porsi, lalu melihat status pesanan melalui akses privat di perangkatnya.
- **Pemilik** menerima pesanan, memverifikasi pembayaran, melayani transaksi kasir dan mengatur produk, jadwal serta tarif. Pembayaran tunai pesanan web tetap tercatat pada nomor asal.
- **Ringkasan** menghitung transaksi selesai dan lunas berdasarkan waktu selesai di WIB. Omzet mencakup produk dan kemasan. Ongkir dilaporkan terpisah.

## Arsitektur

```mermaid
flowchart LR
    A["Pelanggan dan pemilik"] --> B["React + TypeScript di Vercel"]
    B --> C["Edge Function warung"]
    C --> D["PostgreSQL di Supabase"]
    B --> E["Auth pemilik"]
    C --> E
    C --> F["Storage"]
    D --> G["Realtime"]
    G -->|Kejadian pesanan untuk pemilik| B
```

Vite membangun aplikasi. Zustand menyimpan draf pelanggan dan kasir secara terpisah. Leaflet menampilkan peta OpenStreetMap dan Recharts menampilkan laporan. Server memeriksa harga, kelayakan pengantaran dan hak akses. PostgreSQL menyimpan seluruh bagian pesanan dalam satu transaksi.

| Lokasi | Isi |
| --- | --- |
| [src/app](src/app) | Rute dan gaya dasar |
| [src/features](src/features) | Katalog, keranjang, checkout, status pesanan dan fitur pemilik |
| [src/lib](src/lib) | Akses API dan utilitas bersama |
| [supabase](supabase) | Migrasi, data awal dan fungsi server |
| [tests](tests) | Pengujian kontrak dan database |
| [docs](docs) | Laporan verifikasi serta materi presentasi |

## Menjalankan aplikasi

Untuk proyek Supabase baru, ikuti [panduan dashboard Supabase](SUPABASE.md). Panduan ini menyiapkan database, akun pemilik, Edge Function dan konfigurasi frontend tanpa WSL atau Docker.

Gunakan Node.js 24 dan npm 11. Dari akar repositori, jalankan `npm ci`. Untuk menghubungkan frontend ke backend yang sudah disiapkan, salin [.env.example](.env.example) menjadi `.env.development.local`, lalu isi URL Supabase dan kunci **publishable**. Simpan kunci server hanya di server.

Jalankan `npm run dev` dan buka alamat yang ditampilkan Vite. Halaman pemilik berada di `/admin`. Katalog, transaksi dan login membutuhkan Supabase aktif dengan [migrasi](supabase/migrations), [data awal](supabase/seed.sql) dan [fungsi warung](supabase/functions/warung/index.ts).

Untuk memakai konfigurasi hosted yang terpisah, isi dua variabel yang sama di `.env.hosted.local`. Jalankan `npm run dev -- --mode hosted`. Mode ini mengakses data proyek yang dipilih, termasuk saat frontend berjalan di localhost. Gunakan proyek uji terpisah untuk latihan yang mengubah data. Demo online tidak memerlukan WSL atau Docker.

Di Windows, gunakan [npm-local.cmd](npm-local.cmd) jika Node portabel tersedia di `.tools/node`. Contoh perintah dari akar proyek dalam PowerShell setelah menyiapkan konfigurasi hosted

```powershell
.\npm-local.cmd ci
.\npm-local.cmd run dev -- --mode hosted
```

## Pemeriksaan

Jalankan `npm run lint`, `npm test` dan `npm run build`. Build mencakup pemeriksaan tipe. Pengujian database lokal melalui `npm run test:db` memerlukan PowerShell 7.2+ dan PostgreSQL 17. Lihat [cakupan dan hasil uji](docs/VERIFIKASI.md) untuk perbedaan antara pengujian lokal dan pemeriksaan situs publik.

## Dokumentasi

- [Spesifikasi dan skenario penerimaan](PRD.md)
- [Keputusan teknis](IMPLEMENTATION_PLAN.md)
- [Hasil verifikasi serta status layanan](TASKS.md)
- [Demo online, latihan dan pemulihan lingkungan lama](DEMO.md)
