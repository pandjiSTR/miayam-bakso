# Menyiapkan Supabase melalui dashboard

Gunakan satu proyek **baru dan kosong** khusus demo. Langkah berikut dilakukan melalui dashboard pemilik akun. Jangan mengimpor arsip WSL, data pengujian, atau sandi lokal ke layanan hosted.

Untuk proyek lama yang sudah menjalankan 12 migrasi, jangan jalankan inisialisasi ulang. Perubahan 21 Desember menggunakan [migrasi tambahan](supabase/migrations/20261221000100_order_messages.sql), pembaruan fungsi `warung` dan frontend secara berurutan. Proyek online sudah menerima migrasi dan fungsi.

## 1. Buat proyek

Di [dashboard Supabase](https://supabase.com/dashboard), pilih **New project**. Pilih organisasi dengan paket Free, nama `miayam-bakso` dan [Southeast Asia (Singapore)](https://supabase.com/docs/guides/platform/regions) (`ap-southeast-1`). Simpan sandi database di pengelola sandi pribadi. Jika kuota gratis tidak tersedia, hentikan proses sebelum menyetujui biaya.

Tunggu proyek siap. Di **Authentication**, buka pengaturan [pendaftaran](https://supabase.com/docs/guides/auth/general-configuration). Matikan **Allow new users to sign up** dan login anonim. Pertahankan metode email dan kata sandi untuk pemilik. Jangan buat akun pemilik dulu.

## 2. Inisialisasi database

Gunakan berkas `.tools/dashboard/inisialisasi.sql` yang sudah disiapkan di komputer proyek. Untuk membuatnya kembali setelah mengunduh repositori, jalankan dari akar proyek dengan PowerShell 7.2 atau lebih baru.

```powershell
pwsh -NoProfile -File .\scripts\siapkan-dashboard.ps1
```

Di **SQL Editor**, buat kueri baru, tempel seluruh isi berkas SQL tersebut, lalu jalankan sekali. Untuk menyalin teks secara utuh, gunakan `Get-Content -Raw .\.tools\dashboard\inisialisasi.sql | Set-Clipboard`. Hasil awal yang benar adalah 9 produk, 0 pesanan dan 0 pemilik.

SQL ini menjalankan 13 migrasi dan seed dalam satu transaksi, termasuk kebijakan RLS, dua bucket Storage serta publikasi Realtime untuk `private.order_events`. Jika muncul galat bahwa proyek sudah terisi, periksa proyek tujuan. Jangan menghapus skema atau mengulang migrasi satu per satu. Pemasangan lewat SQL Editor tidak mencatat riwayat migrasi CLI. Selaraskan riwayat sebelum memakai `db push` di kemudian hari.

## 3. Atur Data API dan pemilik

1. Aktifkan Data API. Di [pengaturan API](https://supabase.com/docs/guides/api/using-custom-schemas), atur **Exposed schemas** ke `api` saja lalu simpan. Jangan masukkan `private` atau memberikan hak tambahan kepada tamu. Migrasi telah mengatur izin.
2. Di [Authentication → Users](https://supabase.com/docs/guides/auth/managing-user-data), pilih **Add user → Create new user**. Masukkan email dan sandi pemilik, lalu pastikan email terkonfirmasi. Salin UID pengguna yang baru dibuat.
3. Di kueri baru **SQL Editor**, tempel [hubungkan-pemilik.sql](scripts/hubungkan-pemilik.sql). Ganti teks `GANTI_DENGAN_UID_PEMILIK` di antara tanda petik dengan UID tersebut hanya di dashboard. Jalankan dan periksa bahwa `pemilik_aktif` bernilai 1.

## 4. Pasang fungsi warung

Di [Edge Functions](https://supabase.com/docs/guides/functions/quickstart-dashboard), pilih **Deploy a new function → Via Editor**. Gunakan nama persis `warung` dan ganti seluruh isi `index.ts` dengan [kode fungsi proyek](supabase/functions/warung/index.ts). Deploy fungsi tersebut.

Di pengaturan fungsi `warung`, matikan **Verify JWT with legacy secret** dan simpan agar permintaan katalog dan pesanan tamu dapat masuk. Ini sesuai dengan [konfigurasi fungsi](supabase/config.jsonc). Kode fungsi memeriksa sesi admin lewat Auth, dan fungsi database memeriksa keanggotaan aktif. Pesanan tamu memerlukan token pesanan. Kunci server berasal dari [lingkungan Edge](https://supabase.com/docs/guides/functions/secrets).

## 5. Sambungkan dan uji frontend

Ambil **Project URL** dan **Publishable key** dari [Connect](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs). Di akar proyek buat `.env.hosted.local` dengan dua nama variabel dari [.env.example](.env.example). Isi `VITE_SUPABASE_URL` dengan URL proyek tanpa akhiran path dan `VITE_SUPABASE_PUBLISHABLE_KEY` dengan nilai berawalan `sb_publishable_`. Jangan gunakan sandi database, token akun, `service_role` atau `sb_secret_` di frontend. File tersebut diabaikan Git dan terpisah dari konfigurasi demo WSL.

Jalankan `npm run dev -- --mode hosted`. Di Windows dengan Node proyek gunakan `.\npm-local.cmd run dev -- --mode hosted`. Mulai ulang Vite jika variabel diubah.

- Buka alamat yang dicetak Vite. Periksa sembilan produk. Toko dapat tutup sesuai jam WIB, dan pengantaran awal masih nonaktif.
- Masuk di `/admin` sebagai pemilik. Periksa Ringkasan dan antrean kosong. Setelah keluar, pastikan halaman pemilik kembali meminta login.
- Untuk latihan, gunakan bagian **Latihan U12** di [DEMO.md](DEMO.md). Transaksi yang disimpan akan tetap berada di database hosted.
