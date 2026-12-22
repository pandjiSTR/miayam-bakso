<h1 align="center">Mie Ayam Bakso Pak&nbsp;Dodo</h1>

<p align="center">
  Pembeli bisa memesan dari HP tanpa akun. Pemilik mengelola pesanan web dan kasir dari satu dasbor.
</p>

<p align="center">
  <a href="https://miayam-bakso.vercel.app/#menu"><strong>Lihat menu</strong></a> ·
  <a href="https://miayam-bakso.vercel.app/info">Info toko</a> ·
  <a href="https://miayam-bakso.vercel.app/admin">Masuk pemilik</a>
</p>

[![Beranda Mie Ayam Bakso Pak Dodo dengan jam buka, pilihan layanan, dan tombol Lihat Menu](docs/tampilan/beranda.png)](https://miayam-bakso.vercel.app/)

## Pengalaman pembeli

Pembeli memilih **Di tempat**, **Ambil sendiri**, atau **Diantar**, lalu menyesuaikan isian dan catatan per porsi. Untuk pesanan bungkus, pembeli memilih plastik atau paper bowl sebelum menambahkan makanan ke keranjang. Alat makan opsional seharga Rp1.000 per set untuk setiap porsi yang dipilih.

<p align="center">
  <a href="docs/tampilan/pilihan-porsi.png"><img src="docs/tampilan/pilihan-porsi.png" width="31%" alt="Pilihan kemasan dan alat makan untuk dua porsi Mi Ayam"></a>
  <a href="docs/tampilan/status-pesanan.png"><img src="docs/tampilan/status-pesanan.png" width="31%" alt="Status pesanan yang sedang disiapkan beserta perkiraan waktu siap"></a>
  <a href="docs/tampilan/chat-pesanan.png"><img src="docs/tampilan/chat-pesanan.png" width="31%" alt="Percakapan pembeli dan warung tentang permintaan sambal terpisah"></a>
</p>

- Untuk **pengantaran**, aplikasi menampilkan ongkir dan total pesanan setelah pembeli menandai tujuan di peta.
- Di halaman **Status pesanan**, pembeli bisa mengunggah bukti pembayaran, memantau pesanan, serta mengirim pesan dan foto langsung ke warung. WhatsApp opsional.
- Setelah pesanan selesai, pembeli bisa memberi **ulasan** berbintang dengan atau tanpa komentar. Ulasan tampil di Info Toko tanpa identitas pembeli.

## Operasional warung

Halaman **Pesanan** menampilkan pesanan baru, bukti pembayaran yang perlu diperiksa, dan chat yang menunggu balasan. Untuk QRIS dan transfer, pemilik memeriksa dana secara manual. Saat pembayaran ditandai lunas, pesanan langsung masuk ke tahap **Diproses**.

![Antrean pesanan aktif dengan status pembayaran, tahap persiapan, dan tindakan untuk setiap pesanan](docs/tampilan/antrean.png)

<details>
<summary><strong>Kasir dan pembayaran tunai</strong></summary>

Kasir menghitung total dan kembalian untuk pembelian langsung. Jika pembeli membayar pesanan web di warung, pemilik cukup mencari nomor pesanan asal agar penjualan tercatat satu kali.

![Kasir dengan pilihan menu, rincian pesanan, nominal tunai, dan kembalian](docs/tampilan/kasir.png)

</details>

<details>
<summary><strong>Ringkasan penjualan dan laporan</strong></summary>

Omzet mencakup produk, kemasan, dan alat makan dari pesanan yang selesai dan lunas. Ongkir ditampilkan terpisah. Periode laporan mengikuti waktu penyelesaian pesanan dalam WIB. Pemilik dapat mengekspor laporan ke PDF atau Excel.

![Ringkasan penjualan dengan grafik per jam, menu terlaris, dan daftar transaksi](docs/tampilan/ringkasan.png)

</details>

<details>
<summary><strong>Katalog dan pengaturan toko</strong></summary>

Pemilik dapat memperbarui foto, harga, isian, dan ketersediaan produk. Pengaturan toko mencakup jam buka, jeda pesanan, lokasi warung, tarif antar, serta metode pembayaran.

</details>

> Seluruh tangkapan layar menggunakan data fiktif dari lingkungan uji. Untuk mencoba transaksi, gunakan proyek Supabase terpisah dan jangan mengirim uang.

## Arsitektur

```mermaid
flowchart LR
    Web["Aplikasi React di Vercel"] --> Edge["Edge Function warung"]
    Edge --> DB["PostgreSQL"]
    Web --> Auth["Supabase Auth"]
    Edge --> Auth
    Web --> Storage["Supabase Storage"]
    Edge --> Storage
    DB --> Realtime["Supabase Realtime"]
    Realtime -->|Perubahan pesanan untuk pemilik| Web
```

| Komponen | Tanggung jawab |
| --- | --- |
| [Aplikasi web](src/app) | React, TypeScript, dan Vite untuk antarmuka pembeli dan pemilik. |
| [Fitur](src/features) | Zustand memisahkan draf web dan kasir. Leaflet menampilkan peta OpenStreetMap. Recharts menampilkan grafik penjualan. |
| [Edge Function `warung`](supabase/functions/warung/index.ts) | Menerima permintaan dari [klien API](src/lib), memeriksa sesi pemilik, dan meneruskan permintaan ke fungsi database. |
| [Database](supabase/migrations) | Memvalidasi harga, ongkir, hak akses, dan perubahan status. Pesanan, rincian, pembayaran, dan riwayat awal disimpan dalam satu transaksi. |

## Pengembangan lokal

Siapkan **Node.js 24.x**, **npm 11.x**, dan proyek **Supabase** khusus pengembangan. Katalog, pemesanan, dan akses pemilik memerlukan layanan Supabase yang aktif.

1. Untuk proyek baru yang masih kosong, ikuti [panduan Supabase](SUPABASE.md). Gunakan seluruh [migrasi](supabase/migrations) dan [data awal](supabase/seed.sql), lalu siapkan akun pemilik dan Edge Function `warung`.
2. Salin [`.env.example`](.env.example) menjadi `.env.development.local`. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari proyek pengembangan. Semua variabel `VITE_*` dapat dibaca publik. Simpan kunci server hanya di server.
3. Jalankan perintah berikut dari direktori utama repositori.

```sh
npm ci
npm run dev
```

Buka URL yang ditampilkan Vite. Halaman pembeli tersedia di `/` dan halaman pemilik di `/admin`.

<details>
<summary><strong>Windows dan konfigurasi hosted</strong></summary>

Jika Node portabel tersedia di `.tools/node`, gunakan [`npm-local.cmd`](npm-local.cmd) dari PowerShell.

```powershell
.\npm-local.cmd ci
.\npm-local.cmd run dev
```

Untuk konfigurasi kedua, isi kedua variabel Supabase di `.env.hosted.local` dan jalankan `npm run dev -- --mode hosted`. Perubahan dari localhost akan tersimpan di proyek yang dipilih.

</details>

## Pemeriksaan kode

| Perintah | Cakupan |
| --- | --- |
| `npm run lint` | Pemeriksaan kode aplikasi dan Edge Function |
| `npm test` | Aturan bisnis dan kontrak API |
| `npm run build` | Pemeriksaan tipe TypeScript dan build produksi |
| `npm run test:db` | Pengujian database pada klaster sementara dengan PowerShell 7.2+ dan PostgreSQL 17 |

Lihat [skenario pengujian](tests) dan [hasil verifikasi](docs/VERIFIKASI.md) untuk cakupan uji lokal dan pemeriksaan situs publik.

## Dokumentasi

- [Panduan operasional dan presentasi](DEMO.md) · [PowerPoint](docs/Presentasi-Pak-Dodo.pptx) · [PDF](docs/Presentasi-Pak-Dodo.pdf)
- [Spesifikasi awal](PRD.md) · [Keputusan dan revisi](IMPLEMENTATION_PLAN.md) · [Riwayat pengembangan](TASKS.md)
