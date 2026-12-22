# Daftar tugas Mie Ayam Bakso Pak Dodo

## Kemasan dan tahapan pesanan · 22 Desember 2026

- [x] Setelah pengujian dan migrasi, GitHub main `df4afc1` berhasil tayang di Vercel. Verifikasi browser bawaan pada produksi tanpa transaksi. Pilihan awal kosong pada Ambil sendiri, Diantar dan Kasir bungkus. Dua Mi Ayam, paper bowl dan alat makan Rp31.000. Di tempat bebas pilihan bungkus. Info Toko memuat kelima penilaian, termasuk tiga tanpa komentar, dan total grafik lima. Antrean kosong, pusat notifikasi tanpa pengaturan suara. Lebar 360, 390, 768, 1280 dan 1440 px tanpa luapan horizontal pada halaman yang diperiksa, konsol tanpa galat teramati. Perubahan tahap pesanan, pembayaran dan pengiriman rating hanya diuji secara terisolasi.

- [x] Susun [rencana pelaksanaan](IMPLEMENTATION_PLAN.md#rencana-pelaksanaan) sesuai permintaan terbaru. Konfirmasi Rp1.000 per set per porsi terpilih. Tinjauan kode menemukan penyaring komentar kosong di `api.get_reviews` dan grafik yang hanya menghitung daftar terbaru. Belum diuji dalam transaksi.
- [x] PRD §4–6, §8, U01–U03, U06, U09–U12, U20–U27, U31–U37. Implementasi lokal pilihan kemasan, alat makan per porsi, kontak opsional, status ringkas tanpa suara, perubahan tahap dari kartu dan ulasan tanpa komentar.
- [x] Migrasi 20261222000200 lulus uji database setelah mempertahankan SECURITY DEFINER pada pemeriksaan akhir pesanan. Lint, tipe, 42 tes dan build lokal serta hosted lulus.
- [x] Uji Playwright di browser bawaan pada 360, 390, 768, 1280 dan 1440 px. Dua Mi Ayam dengan paper bowl dan alat makan Rp31.000, berubah menjadi Rp26.000 di tempat. Ambil sendiri tanpa WhatsApp, QRIS simulasi, bukti, chat bergambar, verifikasi otomatis ke Diproses, Siap, mundur tanpa mengubah Lunas, Siap dan Selesai. Rating empat bintang tanpa komentar tampil di daftar dan grafik. Kasir Rp15.500, kembalian Rp4.500, omzet gabungan Rp46.500. Transfer tanpa WhatsApp dibatalkan dengan alasan. Foto tablet dan filter HP dirapikan dan diuji ulang. Auth, Realtime, peta dan QR memakai simulasi. Layanan sementara dihentikan.
- [x] Migrasi 20261222000200 dijalankan dalam transaksi melalui SQL Editor Supabase setelah uji terisolasi. Hasil ALUR_PESANAN_OK 5 true. Izin dan RLS diperiksa. Riwayat CLI tidak diubah. Edge Function yang sama menangani permintaan baru tanpa perubahan kode.

## Penyempurnaan visual pelanggan dan pemilik · 22 Desember 2026

- [x] Tahap 1 dan 2 untuk PRD §4–7. Tata ulang Ringkasan, laporan, Kasir, Produk, Pesanan, Pengaturan serta beranda, detail menu, pencarian, navigasi dan Info Toko. Gunakan sampul dari pemilik tanpa label ilustrasi. Tanpa fitur baru atau perubahan data.
- [x] Playwright di browser bawaan dengan PostgreSQL 17 sementara. Kasir bungkus dua porsi Rp32.000, tunai Rp50.000, kembalian Rp18.000. Ringkasan menampilkan satu transaksi dan dua porsi. Tidak ada luapan halaman pada lima lebar di seluruh tab admin serta laporan dan rentang kustom.
- [x] Uji pelanggan dan admin pada 360, 390, 768, 1280 dan 1440 px di browser bawaan. Periksa sampul, navigasi, Unduh, pencarian kosong dalam kategori Minuman, detail, checkout dan status. Pembayaran web Rp16.000 di Kasir memperbarui pesanan asal menjadi Lunas. Ulangi dengan tablet setelah memperbaiki label Tutup yang terbelah. Tidak ada galat konsol yang teramati. Hentikan kedua klaster sementara.
- [x] Lint, tipe, 40/40 tes serta build lokal dan hosted lulus sebelum push. Transaksi hanya di lingkungan terisolasi dengan autentikasi simulasi.
- [x] GitHub main `7f5d9b4` dan Vercel berhasil. Verifikasi produksi dengan browser bawaan di lima lebar yang sama. Beranda dan Info Toko memuat sampul 2400 × 1600 tanpa label ilustrasi. Lihat Menu membuka katalog dan Unduh tampil setelah jam layanan. Ringkasan, laporan, Produk, Kasir, Pengaturan dan Pesanan dapat dibuka tanpa luapan horizontal atau galat konsol yang teramati. Tanpa transaksi atau perubahan pengaturan di produksi.

## Penghapusan struk dan perapian antarmuka · 22 Desember 2026

- [x] Migrasi 20261222000100 diterapkan lewat SQL Editor Supabase dalam satu transaksi. Pemeriksaan versi ketiga fungsi dan izin lulus. Hasil TANPA_STRUK_OK true 9 true. Katalog berisi sembilan produk, pesan lama tidak tampil, respons tetap kompatibel. Riwayat CLI tidak diubah. Kode Edge tetap sama.
- [x] Commit 9ddc0c5 di main berhasil tayang di Vercel. Browser bawaan pada produksi memeriksa sembilan produk, validasi mi, FAQ baru, Unduh, Ringkasan, Ulasan, Pengaturan tanpa struk, pintasan kasir, rekap bertanggal Indonesia, tombol ekspor, laporan tujuh hari dan rincian transaksi lunas web serta kasir tanpa kontrol struk. Pengujian baca saja tanpa transaksi baru. Riwayat pelanggan di browser kosong sehingga status pelanggan lunas dan hasil kasir setelah pembayaran diverifikasi lewat uji terisolasi di bawah.
- [x] Produksi pada lebar 360, 390, 768, 1280 dan 1440 px. Grafik tujuh hari sempat melebar saat ukuran berubah, pengukuran ulang setelah tampilan selesai menyesuaikan menunjukkan selisih lebar nol pada kelima ukuran. Tidak ada galat atau peringatan konsol pelanggan dan admin.

- [x] Hapus struk pelanggan dan admin beserta pengaturannya. Rincian pesanan, bukti pembayaran, kembalian, rekap dan ekspor laporan dipertahankan sesuai PRD §4–6, U11, U12, U24 dan U30. Uji PostgreSQL 17 dengan 16 migrasi lulus termasuk penolakan pengaturan struk tanpa menghapus pesan lama.
- [x] Playwright di browser bawaan dengan PostgreSQL 17 sementara, Edge lokal dan sesi simulasi. U11 dua Bakso Biasa bungkus plastik Rp32.000, diterima Rp50.000, kembali Rp18.000. U24 satu pesanan web Rp16.000 dibayar di kasir, nomor tetap dan status pelanggan Lunas. Rincian menu, kembalian, chat, rekap dan tombol ekspor tetap tersedia. Tanpa transaksi produksi.
- [x] Pengujian 360, 390, 768, 1280 dan 1440 px pada Ringkasan, Pengaturan, Kasir, hasil transaksi dan status pelanggan lunas. Tidak ada luapan horizontal, kontrol struk, galat atau peringatan konsol. Pintasan F2 dan F4 tersembunyi pada HP. Tanggal rekap, ulasan kosong dan petunjuk pilihan mi diperiksa. Server uji sudah berhenti.
- [x] Pemeriksaan tipe, lint, 40/40 tes aplikasi, build lokal dan build mode hosted lulus. Aset utama hosted `index-sk5btuBq.js`. Belum mengulang semua U01–U38 atau mengunduh berkas laporan.

## Finalisasi pelanggan dan operasional · 21–22 Desember 2026

- [x] Uji Playwright dua peran di browser bawaan dengan PostgreSQL 17 sementara, kode Edge lokal, Auth, Realtime, gambar dan tile simulasi. Web transfer Rp31.000 selesai lunas termasuk ongkir Rp5.000. Tunai kasir Rp5.000 kembali Rp15.000. Rekap Rp36.000 diterima, omzet Rp31.000 serta selisih lebih Rp1.000 ketika kas aktual Rp6.000. Satu bukti, dua chat bergambar, satu ulasan. Uji jeda dan buka kembali, jadwal, libur khusus, stok massal, rekomendasi dan urutan, notifikasi, estimasi, pencarian, riwayat dan petunjuk Unduh.
- [x] Pemeriksaan lebar 360, 390, 768, 1280 dan 1440 px di browser bawaan. Tidak ada luapan halaman saat memeriksa katalog, detail, keranjang, checkout, peta, riwayat, info, pengaturan, produk, notifikasi dan rekap. Perbaikan lanjutan pada tinggi peta, keterangan kemasan dan panel minimum. Koneksi alat sempat terputus saat pemeriksaan PDF, transaksi diperiksa kembali tanpa pengiriman ulang.
- [x] Build hosted index-0isdipJE.js, tipe, lint tanpa peringatan, 40 tes aplikasi, 15 migrasi dan test:db lulus. U12 juga diuji terhadap rekap Rp88.500 diterima dengan omzet Rp80.500.

- [x] Tahap 1, PRD §4, cakupan terkait U01–U10, U16–U22. Pencarian, foto, keranjang, checkout, peta, riwayat, FAQ dan tombol Unduh. Pergerakan peta menghapus tarif lama. Untuk titik di luar radius, pengganti PostgREST mengembalikan 503 generik, konfirmasi diblokir. Penolakan jarak diuji terpisah di PostgreSQL.
- [x] Tahap 2, PRD §5–8, cakupan terkait U11–U15, U23–U30, U34–U37. Notifikasi, katalog massal, jadwal, jeda, estimasi, rekap harian, kasir, struk dan aktivitas. Ekstraksi teks PDF lokal dari modul yang sama memeriksa pesan struk, kembalian, ukuran 58 dan 80 mm, rekap serta gambar logo. Penyimpanan berkas di perangkat melalui dialog unduhan browser belum dikonfirmasi.
- [x] Migrasi 20261221000300 via SQL Editor Supabase di browser bawaan setelah uji transaksi. OPERASIONAL_OK true true true. Tidak ada perubahan kode Edge. Uji tambahan COD dan kasir lalu regresi penyegaran keranjang dari kasir. Build final index-Cn8hgrwA.js, tipe, lint, 40/40 tes lulus. Enam transaksi lokal, tiga web dan tiga kasir. Uji lintas tab setelah perbaikan memeriksa keranjang kosong tanpa galat konsol. Klaster dihentikan. Belum mengulang seluruh U01–U38 pada lingkungan terintegrasi.
- [x] 22 Desember 2026. Uji terisolasi dengan Playwright dilakukan sebelum publikasi. Commit c1e7a59 di main berhasil tayang di Vercel. Verifikasi produksi lewat browser bawaan mencakup sembilan produk, hasil pencarian “mie ayam” dan “mie ayma” masing-masing empat, dua minuman setelah beralih dari Terlaris, dua isian Mi Ayam, pembesaran foto, FAQ, jadwal, tombol Unduh dan petunjuk pemasangan. Beranda dan Info Toko tanpa luapan pada lima lebar layar maupun galat konsol. Halaman masuk pemilik dan petunjuk pemulihan diperiksa tanpa mengirim email. Dasbor privat diuji di lingkungan terisolasi. Tidak ada transaksi uji di produksi.

## Penyempurnaan tahap 1 dan 2 sesuai revisi klien · 21 Desember 2026

- [x] PRD §4, cakupan terkait U01–U12, U14–17. Label ilustrasi hanya pada banner. Uji draf, syarat pengantaran, peta besar, checkout dengan konfirmasi, minuman, status dan PDF pelanggan. Keranjang tidak menyimpan catatan atau kontak. Pengujian laporan dan struk dari transaksi Rp13.000 sesuai.
- [x] PRD §5–8, cakupan terkait U21–26 dan U30. Dasbor, pintasan, chat dua kolom, penanda baca lintas konteks, kasir, laporan, balasan dan tindak lanjut ulasan. Uji terisolasi pertama lulus, termasuk dua browser pelanggan tanpa penyimpanan bersama dan pengulangan kasir tanpa duplikasi.
- [x] PostgreSQL 17 sementara dan test:db lulus setelah mempertahankan bentuk respons ulasan tanpa balasan dan memperbarui jumlah tabel privat yang diuji RLS menjadi 14. Seusai Playwright terisolasi, migrasi 20261221000200 diterapkan melalui SQL Editor proyek warung di browser bawaan. Hasil LAYANAN_OK, RLS aktif, akses anonim ke tabel baru ditolak. Rute Edge yang terpasang tetap digunakan. Tidak ada pesanan, perubahan rekening atau ulasan uji di produksi.
- [x] Build hosted `index-Db8Yn72B.js`, pemeriksaan tipe, lint, 39 tes Node dan lima rangkaian Playwright terisolasi sebelum push lulus. Ukuran 360, 390, 768, 1280 dan 1440 px mencakup konfirmasi checkout, pusat chat, ulasan dan laporan. COD sentuh, pengulangan draf kasir, F2/F4, verifikasi transfer, gambar, sinkronisasi baca, QRIS batal serta ekspor bulanan terfilter lulus. Excel QRIS memuat satu pembatalan dan omzet Rp0. Auth, Realtime, QRIS dan tile digantikan secara lokal. Klaster sementara sudah dihentikan. Belum menjalankan ulang seluruh U01–U38 di lingkungan terintegrasi.
- [x] GitHub main `24ed817`, deployment Vercel sukses. Browser bawaan pada 360, 390, 768, 1280 dan 1440 px menampilkan banner hingga navigasi tanpa luapan horizontal. Katalog online memiliki sembilan menu, hanya sampul berlabel ilustrasi. Memilih Diantar menampilkan minimum 2 porsi, radius 4 km dan ongkir mulai Rp5.000. Detail Mi Ayam memuat deskripsi, bawang goreng dan sawi. Info Toko memuat keadaan ulasan kosong dan akses admin membuka login. Transaksi, balasan publik dan sesi pemilik hanya diuji secara terisolasi.

## Persiapan presentasi tahap 1 dan 2 · 21 Desember 2026

- [x] Banner satu layar dengan tombol Lihat Menu, jadwal, tautan Maps dan WhatsApp, metadata, riwayat, pesan lagi dan PWA. Playwright MCP memeriksa enam ukuran layar pada pratinjau, ikon 192/512, service worker aktif dan pesan koneksi terputus. Ikon gagal dimuat saat jaringan sengaja dimatikan.
- [x] Pemulihan akses pemilik lewat Auth tiruan, pemicu nada, pin warung, pusat chat, Kanban, struk, perbandingan dan ekspor laporan. Nilai transaksi uji Rp13.000 cocok pada Excel dan PDF. Lebar halaman PDF struk 58 dan 80 mm sesuai. Pemeriksaan cetak memakai pengganti perintah cetak browser.
- [x] Pemasangan bersih dari lockfile di folder uji, build hosted `index-l1tRsl4j.js`, pemeriksaan tipe, lint dan 37 tes lulus. Peringatan konfigurasi npm pengguna `allow-scripts` tidak menghalangi pemasangan.
- [ ] Verifikasi operasional dengan printer fisik dan email pemilik sungguhan, termasuk URL pengalihan Supabase. Pengujian sesi ini tidak mengirim email atau transaksi nyata.
- [x] Sebelum push, empat rangkaian Playwright terisolasi lulus. Cakupan terkait PRD §4–7, U01–03, U10–12, U14–17, U21–26 dan U30. Lebar 360, 390, 768, 1280 dan 1440 px tanpa luapan horizontal terdeteksi pada tampilan yang diuji. Status tutup manual tidak menjanjikan waktu siap. Pin batal kembali ke nilai semula. Transfer, kirim ulang bukti, chat gambar, balasan cepat, ulasan, pesan lagi, pembatalan QRIS, kasir dan COD lulus. Klaster PostgreSQL sementara dihentikan. Pengujian memakai Edge lokal dan pengganti Auth, Realtime, tile dan QRIS. Belum mengulang seluruh U01–U38.
- [x] GitHub main `fc3ed79`, deployment Vercel sukses. Playwright online pada 360, 390, 768, 1280 dan 1440 px memeriksa banner, Lihat Menu, pencarian, isian Mi Ayam, Info Toko dan tautan kontak. Login dan akses formulir lupa kata sandi diperiksa tanpa mengirim permintaan. Tidak ada galat konsol atau luapan horizontal yang terdeteksi. Playwright MCP mengonfirmasi sembilan menu, aset `index-l1tRsl4j.js`, tiga ikon manifest, service worker aktif dan posisi menu tepat di atas setelah klik. Bukti lokal tersimpan di `.playwright-mcp/online-390.png` dan `.playwright-mcp/online-1280.png`.

## Penyegaran antarmuka · 21 Desember 2026

- [x] PRD §4–7. Beranda dan menu, isian, keranjang dan pembayaran, progres dan chat, Info Toko serta lima menu admin diperbarui.
- [x] Playwright pertama pada lima lebar menemukan luapan 6 px di progres dan pratinjau bukti ganda saat unggah ulang. Keduanya diperbaiki. Uji ulang tiga sesi lulus, draf percakapan terjaga. Pengujian sentuh mengonfirmasi kembalian Rp15.000 dan tahap COD lengkap. Notifikasi kini mengikuti halaman asal.
- [x] Build hosted `index-D1bQ5p2J.js`, pemeriksaan tipe, lint dan 33 tes lulus. Playwright lokal sebelum push memeriksa 17 tampilan masing-masing pada 360, 390, 768, 1280 dan 1440 px tanpa luapan horizontal yang terdeteksi. Tiga rangkaian uji terisolasi lulus, termasuk penggantian bukti tunggal, chat, indikator baca, progres, ulasan, pembatalan QRIS, stok, kategori, penjualan kasir dan alur COD. PostgreSQL sementara, kode Edge lokal, pengganti Auth, Realtime dan QRIS. Semua klaster uji dihentikan.
- [x] Playwright MCP pada pratinjau lokal dengan katalog hosted memeriksa fokus setelah tutup detail dan pemulihan dari permintaan yang sengaja diputus. Setelah Coba lagi muncul sembilan produk. Cakupan terkait U01, U10, U14, U16–17, U21, U26, U28 dan tampilan §5–7. Uji ini bukan pengulangan menyeluruh U01–U38.
- [x] Commit aplikasi `dbb438e` di main berhasil diterapkan Vercel. [Produksi](https://miayam-bakso.vercel.app/) menyajikan `index-D1bQ5p2J.js` dan `index-DiQoBdcl.css` sesuai build lokal. Playwright memeriksa sembilan menu, detail dengan bawang goreng dan sawi, Info Toko di lima lebar serta pengalihan ke login pemilik. Tidak ada galat konsol atau luapan halaman dalam pemeriksaan publik. Bukti lokal di `.playwright-mcp/online-390.png`, `online-1280.png` dan `baru-*.png`. Seluruh transaksi tetap terisolasi. Gunakan foto lokasi asli saat pemilik menyediakannya.

## Uji Playwright lanjutan · 21 Desember 2026

- [x] Playwright di [Vercel](https://miayam-bakso.vercel.app/) pada 390 px dengan layanan produksi. Semua empat varian Mi Ayam hanya menawarkan bawang goreng dan sawi. Dua isian berbeda tetap menjadi dua baris. Toko tutup mengunci checkout. Riwayat dan ulasan kosong tampil, rute pemilik tanpa sesi membuka login. Pada satu pengukuran, katalog tampil setelah 3,4 detik, seluruh 11 gambar setelah 7,1 detik dan pemuatan ulang berhasil.
- [x] Tiga sesi Chrome terisolasi memakai JavaScript Vercel `index-C4D2IT3h.js`, kode Edge lokal dan PostgreSQL 17 sementara. Pelanggan 390 px, admin 1280 px dan pengunjung 360 px. Akses tanpa token ditolak. Pesanan, bukti serta chat bergambar dua arah tampil tanpa muat ulang. Draf admin tetap utuh. Bukti kosong dan rusak ditolak. Bukti pengganti bisa dibuka setelah penolakan dan disetujui admin.
- [x] Progres Masuk → Diproses → Siap → Selesai terpantau otomatis. Komentar dan rating 4 bintang tersimpan, komentar terlihat admin dan tampil tanpa nama di Info Toko. Formulir tidak muncul lagi setelah pemuatan ulang. Pembatalan QRIS menutup chat dan menyembunyikan progres. Uji transaksi selesai tanpa galat konsol. Auth, notifikasi Realtime dan gambar QRIS disimulasikan. Klaster uji dihentikan. Sesuai pilihan pengguna, tidak ada transaksi, ulasan atau perubahan pengaturan di produksi.

- [x] Pin merah 52 × 60 px terlihat di atas ubin OpenStreetMap asli pada 390 px dengan koordinat uji. Gangguan peta memblokir konfirmasi. Coba lagi berhasil. Menggeser pin membatalkan tarif lama dan menghitung ulang jarak dari 0 ke 0,69 km. Ketuk lokasi baru, konfirmasi ulang dan atribusi peta diperiksa. Bukti lokal di `.playwright-mcp/duo-peta-osm.png`, `duo-chat.png` dan `duo-bukti.png`.
- [ ] Belum diuji bersama dalam transaksi produksi dengan sesi admin asli. Transfer bank masih nonaktif di situs saat pengujian. Pertahankan transaksi terisolasi sesuai pilihan pengguna.

## Rilis online · 21 Desember 2026

- [x] SQL Editor proyek Supabase terhubung. Paket migrasi diuji dari 12 migrasi lama pada PostgreSQL 17. Produksi mengembalikan `RILIS_OK`, 7 pesanan sebelum dan sesudah, 0 pesan tersisa, 8 relasi isian Mi Ayam, 16 fungsi API. Uji subtransaksi mencakup bukti transfer, chat bergambar dua arah, status dan ulasan, dengan pembatalan data uji dan nomor sementara.
- [x] Dashboard mengonfirmasi pembaruan fungsi `warung`. API online memberi 200 untuk katalog dan ulasan, sembilan menu, dua isian untuk masing-masing empat Mi Ayam. Unggahan rusak ditolak 400, akses tamu acak serta admin tanpa sesi ditolak 403. Saat pemeriksaan toko tutup, pengantaran aktif, pembayaran tunai dan QRIS. Transfer masih nonaktif.
- [x] Push `35ab417..5ed6e45` ke GitHub main. SHA jarak jauh cocok. [Website produksi](https://miayam-bakso.vercel.app/) melayani `index-C4D2IT3h.js` sesuai build hosted. Pada 360, 390, 768, 1280 dan 1440 px, Chrome terisolasi dengan layanan online menampilkan sembilan menu, pilihan bawang goreng dan sawi, serta keadaan ulasan kosong. Rute admin tanpa sesi menampilkan login. Tidak ada luapan pada layar yang diperiksa atau galat konsol.
- [x] Playwright MCP sempat melewati batas waktu muat ulang. Pengulangan dengan Chrome terisolasi dan koneksi langsung berhasil. Katalog tampil dalam 12 detik dan semua 11 gambar selesai dalam 67 detik pada koneksi uji 390 px. Muat ulang berhasil. Uji lagi pada jaringan presentasi dan evaluasi ukuran berkas foto.
- [x] Uji alur dengan JavaScript Vercel pada 390 dan 1280 px, koneksi API dialihkan ke PostgreSQL sementara dan kode Edge lokal. Pengiriman serta pembukaan gambar dua arah, penolakan dan unggah ulang bukti, tahap pengantaran dan di tempat, penyelesaian, rating dan komentar lulus. Auth, Realtime dan ubin peta pada uji ini memakai pengganti lokal. Tidak membuat pesanan publik atau menggunakan akun pemilik asli.

## Presentasi klien · 21 Desember 2026

- [x] Migrasi privat dan seed diuji pada klaster PostgreSQL 17 sementara. Akses silang ditolak, kegagalan bukti di-rollback, pengulangan pesan dan ulasan diperiksa.
- [x] Pemeriksaan pertama alur lokal pada 360, 390, 768, 1280 dan 1440 px dengan Chrome terisolasi. Kirim gambar dua arah, buka bukti, konfirmasi manual, selesaikan dan ulas pesanan. Pemeriksaan Info Toko terisolasi lewat MCP Playwright pada lima ukuran.
- [x] Implementasi lokal sesuai amendemen PRD §2, §4–5, §7–8. TypeScript, Deno 2.9.9, lint, 31/31 uji Node, build dan test:db lulus. Uji terkait U01–U03, U06–U10, U14, U19, U26, U34 dan U38 mencakup sebagian skenario melalui modul, SQL dan browser. npm 11.12.1 dipulihkan hanya di .tools/node dari salinan yang tersedia, tanpa perubahan lockfile atau instalasi global.
- [x] Uji ulang dengan Playwright lokal dan PostgreSQL 17 sementara pada lima lebar. Kode Edge dijalankan lewat Node dengan pengganti Auth, PostgREST, Realtime dan tile peta lokal. Diantar 390 px dan Di tempat pada empat lebar lain. Pin manual, empat/lima tahap, gambar PNG dan JPEG, penolakan berkas teks, percakapan, verifikasi transfer dan ulasan lulus. Tidak terdeteksi luapan horizontal, target tombol di bawah 44 px atau galat konsol. Bukti lokal di `.playwright-mcp/client-status-390.png` dan `.playwright-mcp/client-status-1280.png`. Server uji dihentikan.
- [ ] Sebelum menerima pembayaran nyata, verifikasi data rekening dan QRIS dengan pemilik. Belum mengulang U01–U38 lengkap atau menguji sesi pemilik, unggahan berhasil dan sinkronisasi lintas perangkat secara menyeluruh di Supabase hosted. WSL masih diarsipkan. Status penerbitan ada di [rilis online](#rilis-online--21-desember-2026).

**16 Desember 2026 · [Demo Vercel](https://miayam-bakso.vercel.app/) aktif · Supabase terhubung · 38/38 skenario lulus di lingkungan lokal**

## Finalisasi 16 Desember 2026

- [x] **F10.** Audit UI dan aksesibilitas, konsistensi identitas toko, pengujian lima lebar dan regresi lokal.
- [x] **F11.** Vercel menerbitkan `a9e2e4f`. Seluruh 26 berkas identik dengan build lokal. Dua belas rute, HTTPS, header status privat, katalog, ongkir dan penolakan akses tanpa sesi atau token lulus. Playwright MCP pada lima lebar menguji menu, detail, fokus dan login. Pada 390 px, Info Toko dan riwayat kosong tampil, dua isian berbeda terpisah di keranjang, kelima rute pemilik meminta login. Tanpa galat konsol, login asli atau transaksi produksi baru.
- [x] **F12.** [README](README.md), [laporan pengujian](docs/VERIFIKASI.md), [demo lima menit](DEMO.md), [PowerPoint](docs/Presentasi-Pak-Dodo.pptx) dan [PDF](docs/Presentasi-Pak-Dodo.pdf) telah diperiksa. Gunakan pemeriksaan perangkat dan layanan di bawah ini sebelum acara.

## GitHub dan Supabase hosted

- [x] Kirim 130 berkas awal ke [GitHub](https://github.com/pandjiSTR/miayam-bakso). SHA `a6cd7ed` cocok dengan `origin/main`. Konfigurasi lokal dan arsip WSL tetap di luar Git.
- [x] Siapkan dan uji SQL sekali jalan untuk dashboard di PostgreSQL 17 sementara. Sembilan produk, nol pesanan, nol pemilik awal. Pengulangan ditolak. Penautan UID yang sama dua kali mempertahankan satu pemilik.
- [x] Siapkan [panduan dashboard](SUPABASE.md) dan dukungan kunci hosted pada fungsi `warung`. Uji lokal lulus, termasuk dua format kunci server.
- [x] Terima URL proyek dan siapkan URL di `.env.hosted.local` yang diabaikan Git. Referensi pada respons Supabase cocok dengan proyek tujuan. Paket dan region belum diverifikasi.
- [x] Verifikasi lewat terminal bahwa Vite mode hosted memuat URL dan kunci publik proyek. Supabase Auth menerima kunci tersebut. Pendaftaran umum dan login anonim nonaktif. Fungsi `warung` membaca katalog melalui Data API dan menghasilkan sembilan produk yang lolos validasi aplikasi.
- [x] Periksa permintaan awal CORS serta penolakan akses tanpa sesi admin dan tanpa token pesanan. Jalankan server lokal mode hosted dan periksa rute, aset serta penolakan HTTP untuk berkas privat.
- [x] Uji validasi checkout hosted tanpa menyimpan penjualan. Server menolak pesanan saat toko tutup dan tarif saat pengantaran nonaktif. Permintaan status sesudah penolakan tidak mengembalikan pesanan.
- [x] Periksa build untuk Vercel dari salinan bersih GitHub `74700b3` dengan kedua variabel hosted. Instalasi, lint, 31 tes, pemeriksaan tipe, build dan pemeriksaan konfigurasi lokal lulus.
- [x] Toko terdeteksi buka. Satu pesanan web simulasi Di tempat untuk Mi Ayam Rp13.000 tersimpan di Supabase. Pembacaan status tamu berhasil dengan nomor dan nilai yang sama. Status awal Baru dan Belum dibayar.
- [x] Baca ulang pesanan simulasi yang sama melalui API tamu hosted. Status Selesai dan Lunas, satu Mi Ayam Rp13.000 tanpa ongkir.
- [ ] Pengguna melaporkan alur berjalan baik. Kemunculan otomatis tanpa muat ulang dan perubahan angka Ringkasan belum diperiksa secara terpisah.
- [x] Periksa [situs Vercel](https://miayam-bakso.vercel.app/) melalui terminal. Status GitHub berhasil, HTTP dialihkan ke HTTPS, 12 rute memuat HTML aplikasi, 26 berkas cocok dengan build lokal. Periksa header privasi status pesanan, CORS, Auth, katalog dan ongkir.

Acuan [PRD v1.4](PRD.md), [panduan sesi](AGENTS.md) dan [rencana fase serta keputusan D1–D8](IMPLEMENTATION_PLAN.md). Urutan fase mengikuti prasyarat di rencana.

**Cara memperbarui** — Saat mulai bekerja, tandai butir aktif dengan teks *sedang dikerjakan* dan biarkan kotaknya kosong. Catat hambatan di butir terkait. Centang setelah hasil diperiksa, lalu tambahkan bukti aman pada catatan sesi. Buka kembali butir yang gagal saat regresi. Perbarui ringkasan fase dan jumlah uji pada setiap sesi. Kelulusan prototipe belum cukup untuk mencentang uji penerimaan akhir.

## F0 · Analisis dan perencanaan

- [x] Baca seluruh PRD §1–11 dan petakan alur tamu, pemilik, data, keamanan, laporan serta uji.
- [x] Tinjau logo dan kedua referensi visual, termasuk perbedaan aset serta pilihan awal.
- [x] Periksa folder, Git, runtime dan alat pengembangan yang terdeteksi tanpa instalasi.
- [x] Catat dependensi, risiko kuota, ambiguitas dan usulan penyelesaian D1–D8.
- [x] Susun AGENTS.md, IMPLEMENTATION_PLAN.md dan TASKS.md.
- [x] Verifikasi integritas sumber, tautan dokumen, cakupan fase serta U01–U38.

## Persiapan Codex sebelum F1

- [x] Periksa konfigurasi awal dan sumber resmi, dukungan CLI serta skill yang sudah terpasang.
- [x] Pastikan Codex menemukan tiga skill yang diminta tanpa duplikasi.
- [x] Siapkan dan uji Playwright MCP serta Context7 MCP khusus proyek.
- [x] Siapkan Supabase MCP dalam keadaan nonaktif sampai tersedia referensi proyek pengembangan.
- [x] Selaraskan keputusan D1–D8, aturan pengujian dan bukti verifikasi di ketiga dokumen.

## F1 · Fondasi setelah instruksi implementasi

- [x] Selaraskan Node LTS dan npm dengan Vercel. Catat versi aktual dan kompatibilitas paket stabil.
- [x] Siapkan Git, pengecualian berkas lokal, contoh konfigurasi tanpa nilai rahasia dan satu lockfile npm.
- [x] Inisialisasi React, Vite, TypeScript ketat dan Tailwind. Tambahkan elemen shadcn/ui, Lucide, Motion dan Zustand sesuai kebutuhan.
- [x] Siapkan struktur per fitur, navigasi semua rute §7, riwayat browser, serta pemisahan layar pelanggan dan admin.
- [x] Siapkan Plus Jakarta Sans, warna, format nominal dan waktu WIB, fokus keyboard, area aman bawah, keadaan memuat, kosong dan gagal.
- [x] Siapkan lint, pemeriksaan tipe dan uji. Buktikan instalasi bersih serta build berhasil tanpa konflik peer atau rahasia di bundle.

## F2 · Beranda dan detail produk

- [x] Siapkan data contoh sesuai §2 untuk MA01–MA04, BK01–BK03 dan MN01–MN02 beserta harga. Tinjau logo dan foto sesuai D5.
- [x] Buat satu beranda dengan foto, logo, status, jam, judul, ringkasan layanan dinamis serta **Lihat Menu ↓** menuju `/#menu`. Hormati preferensi gerak.
- [x] Buat pilihan layanan, tab Semua/Mi Ayam/Bakso/Minuman dan grid HP dua kolom. Tampilkan harga, Habis, badge bersyarat dan tambah.
- [x] Buat navigasi Beranda, Pesanan dan Info Toko. Isi `/info` dengan jam, alamat, kontak dan tarif yang tersedia. Jaga keranjang mengambang di atas navigasi saat berisi.
- [x] Buat panel bawah dengan fokus terkelola, foto, nama, harga, opsi, kemasan, catatan, jumlah dan harga baris langsung. Tutup tanpa mengubah gulir atau data awal.
- [x] Terapkan tujuh isian gratis, mi ayam dasar, sawi yang bisa dihapus, pilihan mi bakso wajib, kombinasi mi dan penghapusan saat Tanpa mi. Minuman hanya jumlah.
- [x] Tampilkan info kuah, sambal dan pelengkap terpisah sekali untuk makanan bungkus. Uji Bakso Urat dengan paper bowl Rp17.500.
- [x] Uji pencarian visual Mi Ayam Bakso Urat, perubahan isian dan keterbacaan harga pada 360 dan 390 px.

## F3 · Prototipe alur pelanggan

- [x] Terapkan D1 dan D3 pada prototipe. Simulasikan rute D2 dengan rahasia contoh di fragmen URL.
- [x] Pertahankan pilihan layanan dan keranjang lintas layar. Bedakan baris sesuai produk, mi, isian, kemasan dan catatan.
- [x] Di `/cart` sediakan ubah, simpan, batal, tambah dengan isian berbeda, jumlah per baris, hapus, tambah menu dan keadaan kosong.
- [x] Pisahkan produk, kemasan dan ongkir. Tampilkan subtotal dekat tombol tetap, tarif belum diketahui dan jumlah makanan yang kurang beserta alternatif.
- [x] Buat `/checkout` satu halaman sesuai tujuh bagian §4.3. Pertahankan input relevan saat kembali. Sembunyikan dan buang data tujuan saat layanan berubah.
- [x] Simulasikan pin manual, izin, konfirmasi, tarif kedaluwarsa, titik di luar jangkauan, ganti layanan dan kegagalan peta tanpa menghapus keranjang.
- [x] Tampilkan metode aktif, label tunai sesuai layanan, total dan syarat belum terpenuhi. Simulasikan **Menyimpan…**, konflik harga, putus jaringan dan konfirmasi berhasil.
- [x] Prototipe `/orders`, peringatan riwayat perangkat dan status privat dengan status pesanan dan pembayaran terpisah, instruksi simulasi serta salin ringkasan.
- [x] Uji contoh total §3 dan §4.3 dari detail sampai status, termasuk perubahan kemasan dan layanan.

## F4 · Skema, izin dan data demo

- [x] Tentukan lingkungan uji terisolasi, siapkan alur migrasi Supabase dan pisahkan konfigurasi uji dari demo. *PostgreSQL 17.10 sementara dan Supabase CLI 3.6.0. Validasi konfigurasi lokal lulus tanpa peringatan. Empat migrasi dan dua kali seed berhasil dijalankan.*
- [x] Jika memakai proyek Supabase pengembangan, verifikasi referensinya, aktifkan MCP sesuai rencana §1, selesaikan OAuth dan periksa batas baca metadata. Tetap nonaktif bila proyek belum tersedia. *F4 lokal, tanpa referensi proyek. Konfigurasi nonaktif terverifikasi.*
- [x] Buat skema `private` dan skema API terbatas. Terapkan PK, FK, CHECK, UNIQUE, tipe uang dan waktu sesuai §8.1. Cabut izin bawaan sejak awal.
- [x] Buat categories, products, options dan product_options beserta aturan arsip, kode, jenis minuman dan kewajiban mi.
- [x] Buat admins, store_settings, delivery_rates dan payment_methods. Validasi singleton, koordinat berpasangan dan metode demo.
- [x] Buat orders, order_items, payments dan order_events. Sertakan sequence nomor, kontak bersyarat, jarak terbatas, rincian nilai, hash unik yang disyaratkan, snapshot dan riwayat hanya tambah.
- [x] Tambahkan lima indeks §8.4 tanpa menggandakan indeks PK atau UNIQUE. Pastikan perubahan katalog tidak menghapus riwayat.
- [x] Terapkan RLS, grants minimum dan pemeriksaan admin aktif. *Terverifikasi pada 12 tabel di PostgreSQL.*
- [x] Daftarkan pemilik demo lewat Auth dan kaitkan ID tanpa kata sandi dalam migrasi. *Login Auth dan satu pemilik aktif terverifikasi pada Supabase native di WSL 2 PakDodo-F4. Demo tetap kosong dari transaksi.*
- [x] Pisahkan bucket foto publik dan QRIS privat. Uji hak tulis dan batasan berkas pada kebijakan SQL serta metadata bucket.
- [x] Uji unggah, ukuran, tipe, unduhan publik dan akses sementara QR pada layanan Storage lokal. *PNG simulasi, akses tanpa izin, MIME teks dan batas 5/2 MiB diuji. URL sementara berhasil lalu ditolak setelah kedaluwarsa.*
- [x] Publikasikan hanya INSERT order_events untuk Realtime. Uji hak skema privat dan kebijakan admin aktif dengan tamu, nonadmin dan admin. *Terverifikasi di PostgreSQL.*
- [x] Periksa pengiriman kejadian lewat koneksi Realtime lokal menggunakan sesi Auth. *Hanya admin aktif menerima baris. Pengguna biasa dan admin nonaktif tidak menerima kejadian. Tamu mendapat 401 tanpa isi baris.*
- [x] Seed satu pengaturan, tiga kategori, sembilan produk, tujuh isian, empat tarif dan tiga metode. Pengantaran mati hingga pin tersedia. Ulangi seed dan periksa data ubahan pemilik tetap utuh.

## F5 · Fungsi server dan pengujian sebelum integrasi

*Diverifikasi dengan PostgreSQL 17.10 dan Supabase native melalui HTTP lokal. UI masih memakai simulasi F3. Uji penerimaan akhir menunggu aplikasi terintegrasi.*

- [x] Terapkan D2, D6 dan D7. Uji POS ketika checkout web ditutup dan akses pembayaran lama saat metode berubah. Pisahkan operasi publik, bertoken dan admin. Verifikasi JWT, aktor, keanggotaan aktif, input, header, keluaran, galat umum dan log aman.
- [x] Implementasikan `get_catalog` tanpa rekening atau data privat dan `quote_delivery` tanpa membuat transaksi. Uji Haversine, ambang pecahan meter, minimum dan koordinat tidak valid.
- [x] Implementasikan `create_order` atomik dengan validasi jam, mode, layanan, metode, produk, opsi, kemasan, stok, harga, tarif dan persetujuan ulang.
- [x] Terapkan UUID, SHA-256 token web, normalisasi dan hash permintaan, pemeriksaan identitas POS, urutan kunci serta pembacaan ulang setelah konflik unik.
- [x] Implementasikan `get_guest_order` untuk satu pesanan dan `report_payment` hanya untuk digital aktif yang belum dibayar. Tolak akses memakai nomor atau UUID saja.
- [x] Implementasikan `list_orders`, `get_admin_order`, `set_order_status` dan `set_payment_status`. Kunci status lama, validasi transisi, alasan batal, pengembalian dan waktu selesai tunggal.
- [x] Implementasikan `create_pos_sale` dengan validasi dana, transaksi langsung atomik dan kembalian. Bedakan pembayaran web pada ID asal.
- [x] Implementasikan `save_catalog` serta `save_settings` dengan daftar kolom per aksi, penguncian, kelengkapan metode dan penyimpanan semua tarif sekaligus.
- [x] Implementasikan `get_sales_summary` dan kalkulasi badge dengan agregasi pesanan dan item terpisah, periode setengah terbuka WIB dan data kosong.
- [x] Buktikan akses minimum, penolakan data palsu, penyimpanan serentak, rollback, pengulangan, tarif, tengah malam dan laporan multi-item sebelum menyambungkan UI.

## F6 · Integrasi pelanggan

*Diverifikasi dengan Playwright MCP, Supabase lokal dan data simulasi di lingkungan uji. D8 memakai tile standar OSM untuk demo interaktif ringan. Pengujian lintas layar admin menunggu F7–F9.*

- [x] Sambungkan katalog, info, layanan dan status toko. Toko tutup tetap memperlihatkan menu dan status lama. Ketiadaan metode aktif memblokir checkout.
- [x] Selesaikan D4 dan D8 untuk simulasi. Muat Leaflet saat perlu dengan atribusi OSM, penanda toko, pin geser dan GPS hanya saat diminta.
- [x] Hubungkan kutipan server. Buang respons lama bila pin berubah. Blokir tarif usang, lokasi gagal dan area di luar jangkauan. Sediakan coba lagi atau ambil sendiri.
- [x] Hubungkan validasi checkout, persetujuan ulang dan pemulihan respons hilang dengan UUID serta token yang sama. Kosongkan hanya keranjang yang berhasil dipesan.
- [x] Terapkan tautan privat sesuai keputusan D2, header token, pembersihan URL, kebijakan referer dan riwayat lokal. Uji muat ulang serta ketiadaan token di log dan tautan keluar.
- [x] Tampilkan **Simulasi pembayaran**, unduh QRIS sementara, salin nominal, data transfer dan waktu bayar tunai/COD. **Saya sudah bayar** hanya mengajukan pemeriksaan digital.
- [x] Siapkan WhatsApp berisi nomor, item per baris, isian, kemasan, total, layanan dan lokasi khusus diantar. Pengguna mengirim sendiri. Sediakan salin ringkasan bila gagal.
- [x] Perbarui status melalui get_guest_order saat halaman aktif. Uji pemulihan jaringan, penghentian pembaruan yang tidak perlu dan status pengembalian.

## F7 · Operasional pemilik

*F7 terverifikasi secara lokal. Kasir dan ringkasan lengkap dijadwalkan di F8.*

- [x] Buat `/admin` dengan email, sandi, tampilkan sandi dan Masuk. Arahkan ke Pesanan jika buka atau antrean aktif, selain itu Ringkasan. Sediakan Keluar di Pengaturan.
- [x] Terapkan lima tab HP serta navigasi kiri desktop, status toko yang membuka kontrol layanan dan penghitung baru. Lindungi data saat sesi berakhir.
- [x] Buat `/admin/orders` dengan Aktif terlama dahulu, Selesai, Dibatalkan, pencarian nama/nomor, filter verifikasi dan pintasan kasir ketika kosong.
- [x] Buat kartu dengan tindakan berikutnya dan detail penuh HP atau panel kanan desktop. Sertakan catatan per porsi, kemasan, alamat, radius, Maps dari pin dan WA bersyarat.
- [x] Hubungkan verifikasi, penolakan dana, siapkan, siap, antar, penerimaan tunai, selesai, pembatalan beralasan dan konfirmasi pengembalian manual.
- [x] Hubungkan Realtime, status koneksi dan muat ulang setelah tersambung. Pertahankan posisi baca dan formulir tanpa mengalihkan layar. Uji draf kasir di F8 setelah kasir tersedia.
- [x] Buat `/admin/products` untuk kategori, produk, harga, deskripsi, foto, opsi awal, pratinjau, arsip dan sakelar Habis dengan pemulihan saat gagal.
- [x] Buat `/admin/settings` untuk operasional, estimasi, profil, logo, kontak, jam, koordinat, minimum, tarif, kemasan dan metode bayar. Sediakan simpan/batal per panel, galat rentang dan pratinjau pembayaran.
- [x] Sebelum penutupan atau penghentian pengantaran, tampilkan jumlah pesanan aktif. Pastikan pesanan lama tetap dilayani.

## F8 · Kasir dan ringkasan

*F8 terverifikasi secara lokal. Transaksi langsung, pembayaran web, pengulangan setelah respons hilang, grafik per jam WIB, periode dan badge telah diuji.*

- [x] Buat `/admin/pos` dengan transaksi baru sebagai awal, Di tempat atau Bungkus, tanpa ongkir, identitas opsional, kategori dan panel pilihan wajib.
- [x] Pakai aturan keranjang bersama, rincian kanan desktop dan **Lihat pesanan** tetap di HP. Pertahankan draf serta nominal saat berpindah atau gagal. Konfirmasi pengosongan draf.
- [x] Sediakan **Bayar pesanan web** lewat pencarian nomor, rincian ID asli dan pencegahan penagihan ulang.
- [x] Terapkan konfirmasi digital, Uang pas, Rp20.000, Rp50.000 dan Rp100.000 yang mengganti nilai. Tampilkan kurang atau kembalian, simpan sekali dan pertahankan hasil sampai Transaksi baru.
- [x] Buat `/admin/overview` dengan Hari ini WIB, Kemarin, 7 hari, 30 hari dan kustom. Tampilkan omzet, transaksi, porsi, rata-rata, ongkir dan pintasan antrean terkini.
- [x] Buat grafik area omzet, batang horizontal produk per unit dan donat transaksi per metode serta layanan dengan angka. Tampilkan rincian transaksi baca saja beserta sumber.
- [x] Tampilkan nol dengan keterangan saat kosong. Periksa maksimal tiga badge makanan terjual selama hari ini dan 29 hari sebelumnya, seri menurut kode, bebas filter admin.

## F9 · Verifikasi dan demo akademik

*Selesai untuk versi terintegrasi lokal. GitHub, Supabase dan persiapan Vercel ditindaklanjuti setelah F9.*

- [x] Uji ulang instalasi bersih, build, lint, tipe, pengujian aturan dan migrasi. Tinjau izin, bucket, log, cache, konfigurasi dan bundle tanpa memaparkan rahasia.
- [x] Uji semua layar lewat Playwright pada 360, 390, 768, 1280 dan 1440 px. Periksa target 44 px, keyboard, pembaca layar, pengurangan gerak, teks Indonesia dan tombol bawah.
- [x] Uji memuat, kosong, gagal, coba lagi dan sukses. Periksa luapan horizontal, pergeseran, tumpang tindih, kontrol yang tidak terjangkau dan konsol. Perbaiki temuan dan ulangi uji sebelum menandai selesai.
- [x] Periksa deployment GitHub–Vercel, HTTPS, fallback SPA dan koneksi Supabase pada URL produksi.
- [ ] Periksa di perangkat nyata izin lokasi, tampilan peta, login pemilik dan pembaruan Realtime pada domain Vercel. Periksa kuota di dashboard sebelum demonstrasi. Gunakan hanya data dan QR simulasi.
- [x] Jalankan dan catat U01–U38 pada versi terintegrasi. Perbaiki kegagalan dan ulangi uji terdampak.
- [x] Latih demo dua sesi pelanggan dan pemilik, transaksi kasir dan rekap U12. Pastikan tidak ada penagihan atau kirim pesan otomatis.

## Penerimaan akhir · PRD §9

Setiap nomor mengacu pada skenario dan hasil yang diharapkan di PRD. Angka fase dalam kurung menunjukkan tempat pemeriksaan awal. Gunakan F9 untuk konfirmasi menyeluruh. Catat tanggal, versi, lingkungan, ID, hasil aktual, status dan bukti yang telah disamarkan dalam catatan sesi.

- [x] **U01** (F3/F6/F7) Pesan dua Bakso Urat dengan isian berbeda → Dua baris berbeda di keranjang, dashboard dan ringkasan WhatsApp.
- [x] **U02** (F2/F6) Pilih semua jenis mi lalu ubah ke Tanpa mi → Harga sama, tidak ada mi tersimpan.
- [x] **U03** (F3/F6) Satu makanan dan dua minuman untuk diantar → Checkout ditahan sampai ada dua porsi makanan.
- [x] **U04** (F5/F6) Jarak 999, 1.000, 2.000, 3.000, 4.000, 4.001 meter → Berturut-turut Rp5.000, Rp8.000, Rp10.000, Rp15.000, Rp15.000, ditolak.
- [x] **U05** (F6) GPS ditolak → Pin manual tetap tersedia.
- [x] **U06** (F3/F6) Ubah contoh Rp56.500 menjadi makan di tempat → Total Rp47.000, ongkir dan kemasan hilang.
- [x] **U07** (F5/F6) Checkout pukul 11.59, 12.00, 19.59, 20.00 WIB sesuai jadwal → Ditolak, diterima, diterima, ditolak.
- [x] **U08** (F5/F6/F7) Produk habis atau harga berubah sebelum checkout → Validasi ulang dan minta pembaruan keranjang.
- [x] **U09** (F6) Tekan Buat pesanan dua kali lalu tutup WhatsApp → Satu pesanan tersimpan, pembayaran belum otomatis lunas.
- [x] **U10** (F6/F7) Checkout QRIS atau transfer → Instruksi langsung tampil, hanya admin dapat mengonfirmasi lunas.
- [x] **U11** (F8) Kasir menerima Rp50.000 untuk dua Bakso Biasa plastik → Kembalian Rp18.000, satu transaksi Rp32.000.
- [x] **U12** (F5/F8) Selesaikan contoh Rp56.500 dan transaksi U11 pada hari yang sama → Omzet Rp80.500, ongkir Rp8.000, 2 transaksi, 4 porsi, rata-rata Rp40.250.
- [x] **U13** (F5/F8) Minuman paling laris, ada pesanan batal dan belum lunas → Badge hanya untuk makanan yang memenuhi syarat.
- [x] **U14** (F4/F6/F7) Tamu membuka admin atau menebak nomor pesanan → Data privat tidak terlihat.
- [x] **U15** (F6/F7) Admin menonaktifkan pengantaran → Ambil sendiri dan makan di tempat tetap tersedia.
- [x] **U16** (F6/F7) Database kosong atau koneksi terputus → Bedakan belum ada data dari kegagalan memuat, sediakan coba lagi.
- [x] **U17** (F2/F6) Ketuk Lihat Menu atau gulir manual → Keduanya menuju pilihan layanan dan katalog yang sama tanpa pindah halaman atau banner kedua.
- [x] **U18** (F3/F6) Buka keranjang contoh bagian 4.3 sebelum memilih titik → Subtotal Rp30.500 dan ongkir belum ditentukan.
- [x] **U19** (F3/F6) Konfirmasi 1,7 km lalu pindah pin ke 4,1 km → Total awal Rp38.500, tarif lama hilang dan pengantaran diblokir.
- [x] **U20** (F3/F6) Ubah pesanan contoh bagian 4.3 menjadi Ambil sendiri lalu Di tempat → Total Rp30.500 lalu Rp29.000, tanpa data tujuan.
- [x] **U21** (F3/F6) Simpan pesanan COD → Halaman status menjelaskan bayar saat diterima tanpa permintaan bukti.
- [x] **U22** (F5/F6) Koneksi putus setelah server menyimpan pesanan → Coba lagi membuka pesanan yang sama tanpa transaksi ganda.
- [x] **U23** (F7/F8) Pesanan web masuk saat pemilik mengisi transaksi kasir → Penghitung bertambah tanpa menutup kasir. Draf tetap ada setelah berpindah tab.
- [x] **U24** (F8) Bayar pesanan web tunai lewat pencarian nomor di kasir → Pembayaran melekat pada ID asli. Nomor yang sudah lunas tidak dapat ditagih ulang.
- [x] **U25** (F8) Tagihan Rp32.000, pilih Rp20.000 lalu Rp50.000 → Simpan diblokir saat kurang Rp12.000, kemudian kembalian Rp18.000.
- [x] **U26** (F7) Dana QRIS belum ditemukan saat verifikasi → Status kembali ke Belum dibayar dan pesanan belum dapat diproses.
- [x] **U27** (F7) Batalkan pesanan aktif yang sudah lunas → Alasan tercatat dan penanda pengembalian tetap ada sampai dikonfirmasi manual.
- [x] **U28** (F7) Tandai menu habis lalu ubah harga produk lain → Katalog mengikuti perubahan dan harga transaksi lama tetap sama.
- [x] **U29** (F5/F7) Simpan rentang ongkir yang tumpang tindih → Tampilkan kesalahan pada rentang terkait dan pertahankan tarif lama.
- [x] **U30** (F8) Pilih periode Kemarin ketika ada pesanan aktif hari ini → Grafik dan transaksi mengikuti periode, antrean tetap menampilkan pesanan aktif saat ini.
- [x] **U31** (F5) Salah satu item gagal disimpan → Tidak tersisa pesanan, pembayaran atau kejadian parsial.
- [x] **U32** (F5/F6) Dua checkout serentak memakai kunci, token dan isi identik → Hanya satu pesanan dan pembayaran tercatat.
- [x] **U33** (F5/F6) Gunakan kunci lama dengan isi atau token berbeda → Permintaan ditolak tanpa membocorkan pesanan lama.
- [x] **U34** (F4/F5/F7) Pengguna login tanpa keanggotaan admin aktif → Daftar pesanan, kejadian realtime dan aksi kasir tidak bisa diakses.
- [x] **U35** (F5/F6) Ubah harga satuan dan ongkir dari perangkat pelanggan → Server menghitung ulang dan meminta konfirmasi jika berbeda.
- [x] **U36** (F5/F7) Dua tab admin menyelesaikan pesanan yang sama → Waktu selesai dan kejadian penyelesaian hanya tercatat sekali.
- [x] **U37** (F5/F8) Satu transaksi banyak item selesai pukul 00.00 WIB → Omzet dan ongkir dihitung sekali pada hari baru, porsi sesuai jumlah makanan.
- [x] **U38** (F4) Jalankan data awal dua kali di lingkungan uji → Tetap ada sembilan produk, tiga kategori dan empat rentang ongkir.

## Pembersihan setelah proyek final

- [x] Periksa dampak dan cadangkan distribusi setelah layanan berhenti. Satu distribusi proyek, tanpa indikasi dependensi lain pada pemeriksaan lokal. Arsip pribadi di `.tools/cadangan` lolos dekripsi dan verifikasi SHA-256.
- [x] Uji impor terpisah, periksa data demo dan uji, lalu hapus salinan sementara. Lihat [panduan pemulihan dan demo](DEMO.md).
- [x] Hentikan layanan dan hapus kedua distribusi setelah memeriksa lokasi, integritas arsip dan data. Bersihkan pemasang di `.tools/wsl-f4` dan alat sementara. Pertahankan Node lokal serta cadangan.
- [x] Nonaktifkan fitur WSL dan copot paket kernel. Periksa status Windows, distribusi, Docker dan port. Docker tidak terpasang. Virtual Machine Platform tetap aktif karena merupakan komponen terpisah yang sudah ada sebelum F4.
- [ ] Tunggu pengguna memulai ulang Windows untuk menyelesaikan perubahan sistem. Kondisi setelah restart belum diperiksa.

## Catatan sesi

| Tanggal | Fase dan versi | Hasil dan bukti | Berikutnya |
|---|---|---|---|
| 16 Desember 2026 | F12 · Materi akademik | Cakupan 38 ID penerimaan dan tautan lokal diperiksa. PowerPoint membuka 8 slide dengan catatan pembicara. Hasil ekspor PDF diperiksa per halaman, teks dan dua tautan demo cocok. Kontras label foto, indikator dan cuplikan laporan diperbaiki. Lint, 31/31 tes, pemeriksaan tipe dan build diulang dan lulus. | Gunakan panduan demo dan cek perangkat asli sebelum acara. |
| 16 Desember 2026 | F11 · Vercel | GitHub main dan Vercel berhasil pada `a9e2e4f`. Playwright MCP publik memeriksa lima lebar layar. Uji ongkir dua porsi 1,7 km Rp8.000, satu porsi dan 4,1 km ditolak. Hasil browser dan HTTP ada di [laporan](docs/VERIFIKASI.md). | Login pemilik asli, GPS fisik, Realtime dan perubahan laporan produksi di luar pemeriksaan publik. |
| 16 Desember 2026 | F10 · UI | Logo dari profil toko di beranda, login dan navigasi pemilik. Gambar pengganti, nama panjang, kontrol keranjang, label checkout, perubahan penghitung dan koneksi. Playwright MCP pada build lokal dengan katalog hosted, fokus pulih setelah Escape. Chromium terisolasi dengan Auth, Realtime, peta dan API simulasi pada 360, 390, 768, 1280 dan 1440 px. U01–U02, U05, U16–U17, U20, dan U23 diuji sebagian sesuai layar. Memuat, kosong, gagal, coba lagi, detail, checkout, draf kasir, produk, pengaturan dan laporan. Tanpa luapan atau galat tak terduga. ESLint, 31/31 tes, typecheck, build dan test:db dengan 12 migrasi lulus | Uji produksi tanpa transaksi dan tanpa sesi pemilik asli |
| 16 Desember 2026 | Vercel · GitHub main 74700b3 | GitHub melaporkan Vercel sukses. HTTP 308 ke HTTPS, HSTS aktif. Dua belas rute HTTP 200 dengan HTML SPA identik. Rute status simulasi mengirim no-referrer dan private, no-store. Tipe berkas benar dan SHA-256 sama dengan build lokal untuk 26/26 berkas. URL dan kunci publik sesuai, pemindaian JS tidak menemukan pola kunci server | Pengujian melalui terminal. Belum memeriksa tampilan dan interaksi browser pada domain produksi |
| 16 Desember 2026 | Supabase · Origin Vercel | OPTIONS 204, katalog dan pengaturan Auth 200. Sembilan produk unik, tiga kategori, empat tarif. Permintaan tanpa sesi admin atau tanpa token tamu ditolak 403. Dua porsi pada 1,7 km Rp8.000, satu porsi dan 4,1 km ditolak 409. Saat diuji toko tutup, jam 12.00–23.59 WIB, tunai dan QRIS aktif. Tanpa penulisan pesanan | Periksa QR simulasi dan status buka menjelang demo. Hasil U01–U38 lokal tetap dicatat terpisah |
| 15 Desember 2026 | Penyelesaian transaksi hosted | Status tamu HTTP 200, completed dan paid untuk simulasi Rp13.000. Katalog kembali menunjukkan toko tutup. main GitHub cocok dengan versi teruji 74700b3. GitHub belum menampilkan deployment Vercel untuk versi tersebut | Impor melalui dashboard Vercel dengan dua variabel publik dari konfigurasi hosted. Verifikasi sesudah URL tersedia |
| 15 Desember 2026 | Transaksi web hosted | Satu permintaan create_order HTTP 200. get_guest_order HTTP 200, validasi respons aplikasi lulus. Satu porsi Mi Ayam Rp13.000, tanpa ongkir dan kemasan. Tidak ada kontak, kredensial atau token pesanan di Git | Tunggu tindakan pemilik di browser untuk konfirmasi Realtime, pembayaran simulasi dan penyelesaian |
| 15 Desember 2026 | Checkout hosted dan persiapan Vercel | Mi Ayam Rp13.000. HTTP 409 toko tutup, 403 untuk status permintaan yang ditolak, 409 pengantaran nonaktif. GitHub main sama dengan HEAD. Arsip Git tanpa konfigurasi lokal, npm ci offline 232 paket, Node 24.24.0, npm 11.21.3. Build produksi 26 berkas, 4,68 MiB. Pemeriksaan teks menemukan awalan jenis kunci dari pustaka Supabase tanpa nilai rahasia. Aturan SPA dan dua header privasi diperiksa di vercel.json | Uji transaksi dengan toko buka memerlukan pemilik. HTTPS dan perilaku Vercel sesudah deployment belum diuji |
| 15 Desember 2026 | Supabase hosted · Pemeriksaan tanpa browser | Auth 200, email aktif, pendaftaran umum dan login anonim nonaktif. OPTIONS 204. Katalog 200, nama warung sesuai, sembilan kode produk unik, tiga kategori dan empat rentang tarif. list_orders tanpa sesi dan get_guest_order tanpa token ditolak 403 dengan private, no-store. Vite hosted port 5173 melayani HTML untuk 11 rute dan 10 JPEG. Akses berkas konfigurasi lokal serta SQL ditolak 403. Tanpa perubahan data | Periksa tampilan dan login di browser pengguna. Hasil 38/38 sebelumnya berlaku untuk lingkungan lokal |
| 15 Desember 2026 | GitHub dan persiapan Supabase | Push awal terverifikasi. SQL gabungan 12 migrasi dan seed lulus di PostgreSQL 17 sementara, pengulangan ditolak. Uji fungsi dengan permintaan HTTP simulasi. 31/31 tes, ESLint, pemeriksaan tipe, Deno dan build lulus. Mode hosted diuji dengan nilai simulasi. Git mengabaikan konfigurasi lokal | Belum ada koneksi ke proyek hosted. Pengguna menangani seluruh aktivitas browser |
| 15 Desember 2026 | Pemeriksaan setelah pencopotan | Perintah Periksa di [panduan demo](DEMO.md) berhasil mendekripsi dan memverifikasi 1.757.818.880 byte setelah fitur WSL dinonaktifkan. Pemindaian 231 berkas teks tanpa indikasi kredensial. Git mengabaikan arsip dan konfigurasi lokal. Hash PRD dan tiga PNG tetap. Node 24.24.0 dan npm 11.21.3 tersedia | Simpan arsip dan profil Windows asal. Demo memerlukan pemulihan backend |
| 15 Desember 2026 | Final lokal · Pemulihan dan pembersihan | Arsip DPAPI 779.635.346 byte. SHA-256 tar cocok. Impor ke PakDodo-F9-Cek berhasil. Migrasi, seed dan fungsi sama dengan repositori. Kedua login pemilik berhasil, masing-masing 9 produk. Demo 0 pesanan, uji 65. Setelah pembersihan, 0 distribusi terdaftar pada profil termuat, 0 port proyek aktif, status fitur WSL 2 (nonaktif), DISM 3010, MSI 0 dan paket kernel tidak terdaftar lagi. Docker tidak terdeteksi | Restart Windows secara manual. Backend telah diarsipkan. Tanpa deploy, push atau sumber daya cloud |
| 15 Desember 2026 | F9 · Pemeriksaan teknis | npm ci offline dengan peer ketat, 232 paket, pohon dan lockfile valid, audit 0 temuan. TypeScript, ESLint, 29/29 uji, build Vite dan 12 migrasi lulus. Playwright MCP pada rute publik. Playwright lokal terisolasi pada sesi privat dan pembayaran. Lebar 360, 390, 768, 1280, 1440 px. Uji fokus, tombol, gulir, gerak dikurangi, label dan keadaan kosong serta pemulihan jaringan. Guidepup virtual 0.33.0 membaca login, beranda, panel produk, keranjang dan checkout. Tanpa NVDA atau uji audio perangkat nyata. Bukti gambar .playwright-mcp/f9-*.png | Demo awal tetap 9 produk dan 0 transaksi. Pengguna menetapkan proyek final. Pencadangan dan pemeriksaan dampak WSL sedang dilakukan |
| 15 Desember 2026 | F9 · Penerimaan 0.1.0 di loopback | U01–U03, U05–U06, U08–U12, U14–U30 diuji di browser. Latihan U12 memakai dua konteks Chromium. Selisih laporan sebesar Rp80.500, dua transaksi, empat porsi dan Rp8.000 ongkir di luar omzet. U04, U07, U12, U13, U29, U31, U35, U37, U38 di PostgreSQL 17 sementara. U14, U32–U36 juga melalui API lokal, RLS, Auth dan Realtime. U36 lulus dengan dua klien HTTP dan dua tab admin, satu HTTP 200 dan satu 409, satu kejadian dan satu waktu selesai, tombol tindakan hilang | Data simulasi. Peta memakai ubin pengganti lokal dan GPS simulasi, hitungan jarak di server. Tautan WhatsApp ditangkap dan ditutup secara lokal. Tidak ada pesan terkirim |
| 15 Desember 2026 | F8 · Pemeriksaan akhir | Recharts 3.11.3 dan react-is 19.3.1 dimuat terpisah. npm ci offline dengan peer ketat, 232 paket, lockfile identik, npm ls, TypeScript, ESLint, 29/29 uji, build, SQL, HTTP, Auth, Storage dan Realtime lulus. 229 berkas tanpa indikasi kredensial. Hash PRD dan PNG tetap. Playwright MCP memeriksa akses publik, dua badge pada katalog uji dan pengalihan sesi tamu pada lima lebar. Playwright lokal memeriksa kasir, panel, pencarian web, laporan dan detail pada 360, 390, 768, 1280 dan 1440 px. Target 44 px, fokus, lebar dan konsol alur normal lulus setelah perbaikan navigasi. Bukti .playwright-mcp/f8-kasir-390.png dan f8-laporan-1280.png | Pengaturan simulasi dipulihkan. Demo lokal tanpa penjualan. F9 menunggu instruksi. Tidak ada publikasi atau sumber daya cloud |
| 15 Desember 2026 | F8 · Kasir | Playwright lokal terisolasi dengan stack uji. U11, U23–U25 lulus. Dua Bakso Biasa plastik Rp32.000, uang Rp20.000 kurang Rp12.000 lalu Rp50.000 kembali Rp18.000. Satu UUID dan satu ID hasil setelah respons sengaja diputus dan halaman dimuat ulang. Pesanan masuk mempertahankan draf dan nominal. Pencarian web menandai lunas pada ID asal dan mencegah tagihan ulang. Edit, pembatalan, duplikasi, pilihan wajib, minuman, pemeriksaan kemasan, konfirmasi pengosongan, QRIS serta transfer simulasi lulus | Draf berada di memori selama berpindah tab admin. Hanya transaksi dengan hasil belum pasti dipertahankan di sessionStorage sampai ada hasil definitif |
| 15 Desember 2026 | F8 · Ringkasan | PostgreSQL 17, 12 migrasi. U12 terisolasi menghasilkan omzet Rp80.500, 2 transaksi, 4 porsi, ongkir Rp8.000, rata-rata Rp40.250. U13 memeriksa empat makanan seri, 15 minuman dan tiga badge menurut kode. U37 memeriksa satu transaksi multi-item di jam 00 WIB. U30 di browser memeriksa Hari ini, Kemarin, 7 dan 30 hari, kustom, tanggal tidak valid, hasil kosong, antrean tetap, badge independen, rincian baca saja dan pemulihan galat | F9 tetap memerlukan U01–U38 di versi terintegrasi |
| 15 Desember 2026 | F7 · Verifikasi akhir | @supabase/supabase-js 2.120.0 terpisah di rute admin. npm ci offline 194 paket, peer ketat, lockfile identik, npm ls, TypeScript, ESLint, 25/25 uji aplikasi dan build lulus. PostgreSQL 17 memeriksa 11 migrasi. Migrasi 11 memperbaiki penolakan DELETE tanpa WHERE oleh PostgREST. Uji HTTP, rollback tarif, RLS, Auth, Storage, Realtime dan permintaan serentak lulus. Pemindaian 215 berkas tanpa indikasi kredensial. SHA-256 PRD dan PNG tetap. Konsol bersih pada alur normal. Satu HTTP 400 saat simulasi loncatan waktu tidak muncul pada uji ulang. Data tersembunyi pada kedua uji kedaluwarsa | Terminal demo diuji dengan berkas tiruan dan penolakan noninteraktif. Layanan demo dan uji dihentikan. WSL proyek berhenti, Docker tidak dipasang. Vite 127.0.0.1:5173 tetap aktif. Jalankan `.\npm-local.cmd run demo:start` lalu `.\npm-local.cmd run demo:akses` untuk akun lokal. F8 menunggu instruksi |
| 15 Desember 2026 | F7 · Operasional pemilik | Playwright MCP mengecek login 360, 390, 768, 1280 dan 1440 px termasuk fokus dan kontrol sandi. Peninjauan otomatis menolak pengiriman sandi uji ke MCP. Playwright lokal terisolasi menguji sesi Auth, nonadmin, logout, tiga arah masuk simulasi, kedaluwarsa lewat jam simulasi, 403, antrean kosong dan pemulihan. Realtime mempertahankan fokus, draf dan posisi kartu. Uji ulang 9 tampilan per lebar setelah perbaikan 2 target sentuh. Bukti katalog di .playwright-mcp/f7-produk-390.png dan f7-produk-1280.png | Gunakan hanya lingkungan lokal untuk data simulasi. Uji draf kasir baru di F8 |
| 15 Desember 2026 | F7 · Alur lintas layar | COD dua baris Rp32.500, kembalian Rp17.500, detail Maps dan WhatsApp tanpa membuka tautan. QRIS ditolak, transfer lunas dibatalkan dengan alasan dan pengembalian manual. U15, U16, U26–U29, U34, U36 diperiksa pada lapisan terkait. Kegagalan simpan stok, coba lagi, harga baru Rp14.000 dengan transaksi lama Rp13.000, unggah dan arsip, minuman, kategori, isian, rekening, QR privat, profil, tarif, penutupan dan pemrosesan pesanan lama lulus | Pengaturan uji dipulihkan. Data transaksi dan foto uji tetap terpisah. Demo tanpa transaksi |
| 15 Desember 2026 | F6 · Alur pelanggan terintegrasi | Playwright MCP pada 360, 390, 768, 1280 dan 1440 px. Sembilan produk, kisi 2/2/3/4/4, detail, info dan checkout tanpa gulir horizontal. Tidak ada galat konsol pada alur normal demo. Eror katalog, toko tutup, stok habis dan metode kosong diperiksa dengan intersepsi. Leaflet terpisah, GPS simulasi ditolak lalu pin manual berhasil. Tombol zoom dan tautan atribusi 44 px setelah koreksi. Peta gagal lalu pulih. Rp30.500 → Rp38.500 pada 1,7 km, pin 4,1 km membatalkan tarif. Balasan lama diabaikan. Ambil sendiri Rp30.500 dan Di tempat Rp29.000 | Pengaturan simulasi pada port 54421 dikembalikan. Pengantaran demo dan metode digital tetap mati sampai data D4 tersedia |
| 15 Desember 2026 | F6 · Checkout dan status | Harga Rp13.000 berubah menjadi Rp14.000 dengan persetujuan ulang. Ketuk ganda, respons terputus setelah HTTP 200 dan muat ulang memakai UUID serta token sama. Respons ditolak setelah pemulihan tetap mengembalikan draf. Tautan privat valid dan salah diuji, fragmen dibersihkan, tanpa token di URL permintaan, body atau pesan WhatsApp. COD, transfer, gambar dan tautan unduh QR sementara, Menunggu verifikasi, Perlu pengembalian dan Dikembalikan lulus. Pembaruan berhenti saat tersembunyi dan pulih saat aktif. Pesan WhatsApp tidak dikirim | Akun pemilik dan layar operasional di F7. Uji penerimaan akhir belum dihitung |
| 15 Desember 2026 | F6 · Pemeriksaan akhir | Leaflet 1.9.4, @types/leaflet 1.9.23, Zod 4.6.7. npm ci ketat di direktori terpisah, npm ls, TypeScript, ESLint, 20/20 uji, PostgreSQL sementara dan build lulus. 204 berkas teks tanpa indikasi kredensial. SHA-256 PRD dan ketiga PNG tetap. Verifikasi demo:start dan demo:stop lulus. WSL berhenti, hanya Vite di port 5173 | Nyalakan layanan demo sebelum menggunakan aplikasi. Pembersihan WSL setelah proyek final |
| 15 Desember 2026 | F5 · U04, U07–U08, U12–U13, U22, U29, U31–U37 pada lapisan server | 6 migrasi baru, 13 operasi, satu Edge Function. SQL lulus untuk jam WIB, Haversine, ambang tarif, isian, harga, rollback, snapshot, pengembalian, pergantian kasir, hak EXECUTE, pengaturan dan laporan. U12 menghasilkan Rp80.500 omzet, Rp8.000 ongkir, 4 porsi, 2 transaksi, rata-rata Rp40.250. Perbaikan hak pemicu saat commit diuji sebagai service_role. HTTP lokal memverifikasi JWT, token, QR lama, POS ketika web tutup serta dua checkout dan dua penyelesaian serentak tanpa duplikasi | Demo lokal terpisah memuat 9 produk, 4 tarif, hanya tunai, pengantaran mati dan 0 transaksi. Kedua layanan dihentikan. PakDodo-F4 berhenti, 0 port Supabase aktif. F6 menunggu instruksi |
| 15 Desember 2026 | F5 · Pemeriksaan akhir | TypeScript aplikasi dan Deno 2.9.9 untuk Edge, ESLint termasuk Edge, 20/20 uji aplikasi, PostgreSQL sementara, integrasi Auth/Storage/Realtime/HTTP dan build lulus. Pemindaian 196 berkas tanpa indikasi kredensial. SHA-256 PRD dan tiga PNG acuan tetap. Tidak ada dependensi aplikasi baru | Gunakan kontrak di rencana untuk F6. Pengujian tampilan terintegrasi dan U01–U38 akhir masih menunggu fase terkait |
| 15 Desember 2026 | F4 · Integrasi Supabase CLI 3.6.0 native di WSL 2 | Ubuntu Base 24.04.5 dan CLI diverifikasi SHA-256. Migrasi dan seed berhasil pada dua lingkungan lokal. Auth membuat pemilik terkonfirmasi dan login berhasil. Demo tanpa pesanan. Storage mengizinkan unggah admin, menolak tamu dan nonadmin, ukuran berlebih dan MIME teks. Foto publik terbaca, QR privat simulasi hanya terbaca lewat akses berizin, tautan kedaluwarsa ditolak. WebSocket empat peran hanya mengirim isi INSERT ke admin aktif. Tamu dapat melihat waktu respons 401 tanpa data baris. Uji ulang setelah restart lulus. PostgreSQL sementara, TypeScript, ESLint, 20/20 uji aplikasi dan build lulus. Pemindaian 185 berkas tanpa indikasi kredensial. WSL berhenti, nol port Supabase aktif | F5 menunggu instruksi. Docker tidak dipasang. Setelah proyek final ikuti tugas pembersihan WSL dan Docker. Uji penerimaan akhir tetap di F9 |
| 15 Desember 2026 | F4 · U14, U34 dan U38 pada lapisan SQL | PostgreSQL 17.10 sementara, 4 migrasi, 12 tabel ber-RLS, 5 indeks §8.4. Uji ulang seed tetap 3 kategori, 9 produk, 7 isian, 4 tarif, 3 metode dan 1 toko. Perubahan pemilik bertahan. Pesanan Rp56.500, POS, arsip, pembayaran, tarif, riwayat dan 60 operasi yang diharapkan ditolak lulus. Hanya admin aktif membaca kejadian. Publikasi hanya INSERT. Pengaitan pemilik dua kali dan izin objek diuji dengan pengganti Auth dan Storage. Klaster dibersihkan | Docker belum tersedia, WSL belum memiliki distribusi. Menunggu izin lingkungan tambahan. Verifikasi login pemilik demo, Storage termasuk URL sementara dan pengiriman Realtime sebelum menutup F4. Supabase MCP tetap nonaktif. F5 belum dimulai |
| 15 Desember 2026 | F4 · Pemeriksaan proyek | Supabase CLI 3.6.0 menerima konfigurasi lokal tanpa galat atau peringatan. TypeScript, ESLint, 20/20 uji aplikasi dan build lulus. Playwright MCP membuka beranda 360 px tanpa galat konsol. Vite mengembalikan 403 untuk konfigurasi Supabase, skrip pengaitan dan bootstrap uji. Pemindaian 182 berkas teks tanpa indikasi kredensial | Uji penerimaan terintegrasi tetap di F9. Tidak ada perubahan antarmuka atau dependensi npm |
| 15 Desember 2026 | F3 · Verifikasi akhir prototipe U01, U03, U06, U18–U21 | TypeScript ketat, ESLint, 20/20 uji dan build lulus. Playwright MCP di server pengembangan dan build lokal pada 360, 390, 768, 1280 dan 1440 px. Edit, batal, duplikasi, hapus, minimum, navigasi, pin dan biaya lulus. Rp56.500 menjadi Rp47.000 hingga status. COD Rp38.500, QRIS unduhan simulasi, transfer, verifikasi tanpa pelunasan, konflik harga, ketuk ganda dan pemulihan satu pesanan lulus. Fragmen hilang, fragmen salah ditolak, riwayat bertahan setelah muat ulang. Alur normal tanpa galat konsol. Simulasi penyimpanan gagal dan salin manual diuji pada build. Pemindaian 169 berkas teks tanpa indikasi kredensial. SHA-256 PRD dan tiga PNG acuan tetap | Draf dalam memori, riwayat lokal khusus simulasi. F4 belum dimulai. MCP Supabase tetap nonaktif. Uji integrasi akhir tetap di F9 |
| 15 Desember 2026 | F3 · Prototipe U18–U21 | Playwright MCP, lebar 360, 390, 768, 1280 dan 1440 px. Keranjang Rp30.500, konfirmasi 1,7 km Rp38.500, 4,1 km diblokir, peta gagal lalu coba lagi, Ambil sendiri Rp30.500 dan Di tempat Rp29.000. Data tujuan dibuang. COD dan muat ulang status berhasil pada 390 px. 20/20 uji otomatis termasuk penyimpanan lokal lulus | Uji edit, konflik, pemulihan dan pembayaran digital melalui antarmuka |
| 15 Desember 2026 | F3 · Aturan draf | 17/17 uji lokal serta pemeriksaan tipe lulus. Estimasi U06 dan U18–U20, pemisahan isian, minimum makanan, tarif dan data wajib sesuai layanan diuji di modul | Periksa perilaku aplikasi melalui browser setelah integrasi lokal |
| 15 Desember 2026 | F2 · Verifikasi prototipe U02 dan U17 | Playwright MCP pada pengembangan dan build lokal di 360, 390, 768, 1280 dan 1440 px. Satu beranda, dua cara menuju menu, filter 9/4/3/2, kisi 2/2/3/4/4 kolom, 11 gambar termuat, tombol minimal 44 px. Mi Ayam Bakso Urat Rp17.000 menjadi Rp34.000 untuk dua porsi. Batal mengembalikan fokus dan gulir. Tanpa mi menghapus ketiga jenis. Bakso Urat paper bowl Rp17.500, ditambah dua Teh Pucuk menjadi Rp27.500 lalu Rp26.000 saat Di tempat. Keranjang tidak menutup navigasi. Tidak ada luapan horizontal, galat atau peringatan konsol pada alur normal. Bukti lokal di `.playwright-mcp/f2-beranda-390.png` | Lanjut F3 bila diminta. Draf masih dalam memori, halaman keranjang dan riwayat masih kerangka. Pin, alamat dan kontak belum tersedia. Uji penerimaan akhir tetap menunggu integrasi |
| 15 Desember 2026 | F2 · Katalog lokal | Pemeriksaan tipe, ESLint, 12/12 uji dan build Vite lulus. Gaya panel yang sempat hilang saat pengembangan diperbaiki dengan sumber Tailwind eksplisit. Playwright menguji data sementara untuk Habis, Terlaris dan pemulihan foto gagal di lima lebar, serta katalog kosong. Semua sembilan produk contoh tetap tersedia, tanpa badge penjualan fiktif | Lanjutkan verifikasi akhir pada data normal di server lokal dan build |
| 14 Desember 2026 | F1 · Lokasi aset dan Git | Origin lokal mengarah ke [repositori proyek](https://github.com/pandjiSTR/miayam-bakso). Tanpa push. Impor logo kini memakai asset/logo/logo.png. SHA-256 logo asli dan hasil build identik. Tujuh PNG makanan 1254 × 1254 terbaca. Lint, tipe, 5/5 uji dan build lulus. Playwright memuat logo bermasker tanpa luapan pada 360, 390, 768, 1280 dan 1440 px, konsol bersih | F2 menunggu instruksi. Tinjau foto Rudal untuk MA04/BK03 dan kebutuhan foto pembuka serta dua minuman |
| 14 Desember 2026 | F1 · Verifikasi akhir 0.1.0 | npm ci dan npm ls --all lulus. TypeScript ketat, ESLint tanpa peringatan, 5/5 uji node:test termasuk format WIB dengan TZ alternatif, build Vite lulus. JS utama 94,69 kB gzip, admin terpisah. Pemindaian 145 berkas teks termasuk hasil build tanpa indikasi kredensial. SHA-256 PRD dan tiga PNG tetap. Tidak ada remote, deploy atau koneksi Supabase. | F1 selesai tanpa penghambat. F2 belum dimulai. Foto ilustratif berizin masih perlu disiapkan |
| 14 Desember 2026 | F1 · Playwright MCP terisolasi | Pada server pengembangan dan build lokal masing-masing 75/75 pemeriksaan (12 rute §7, /#menu, 2 alamat tak dikenal × 360, 390, 768, 1280 dan 1440 px), 65/65 fokus, target ≥44 px. Tidak ada luapan, tumpang tindih, permintaan eksternal, galat atau peringatan konsol saat pemuatan normal. Pergeseran terukur 0 pada build. Logo bermasker diperiksa di HP. Kegagalan modul admin disengaja pada tiap lebar, keadaan memuat, gagal, Coba lagi 48 px, pemulihan dan riwayat mundur/maju berhasil dengan gerak dikurangi | Bukti lokal tersamarkan di .playwright-mcp. Hanya kerangka rute dan keadaan UI. D2 lengkap menunggu F3/F6. U07, U16, U17, U37 dan skenario integrasi lain belum dijalankan |
| 14 Desember 2026 | F1 · Aplikasi 0.1.0 | npm ci dengan peer ketat memasang 182 paket tanpa mengubah lockfile. npm ls --all lulus, npm audit 0 temuan. Tipe, lint, 5 uji format dan build awal lulus. Judul tab kosong di Kasir diperbaiki. Playwright MCP menguji 15 alamat × 5 lebar dan 65 pemeriksaan fokus tanpa kegagalan | Periksa pemulihan, riwayat, hasil produksi lokal dan ulangi pemeriksaan akhir |
| 14 Desember 2026 | F1 · Lingkungan | PRD §7–8, D2/D5/D8 dan gambar diperiksa. Git lokal main tanpa remote. Node 24.24.0 LTS Windows x64 dengan SHA-256 cocok dan npm 11.21.3 di .tools. Node sistem 25.9.0 tetap. Tiga skill tersedia, Supabase MCP nonaktif. Context7 dan metadata npm diperiksa. TypeScript 6.0.3 memenuhi syarat typescript-eslint 8.75.0 (<6.1) | Verifikasi pemasangan bersih, aplikasi dan rute lokal. U01–U38 menunggu fase terkait |
| 14 Desember 2026 | F0 · PRD v1.4 | Hash SHA-256 keempat sumber sama sebelum dan sesudah. Tautan lokal valid, 10 fase dan 13 operasi terpetakan, 38 ID uji unik belum dijalankan. Hanya tiga dokumen ditambahkan | Tinjau keputusan D1–D8 sesuai fasenya. Mulai F1 ketika implementasi diminta |
| 14 Desember 2026 | Persiapan · Codex 0.177.4 | D1–D6 disetujui. Codex menemukan tiga skill aktif tanpa duplikasi. Sesi sementara membaca 25 alat Playwright, 2 Context7 dan 0 Supabase. Uji langsung pada halaman kosong menghasilkan PNG, lima lebar sesuai dan nol galat konsol. Kedua operasi Context7 untuk React berhasil tanpa login. Supabase nonaktif, tanpa koneksi atau perubahan jarak jauh | Mulai sesi baru untuk memuat konfigurasi. Lanjut F1 bila diminta. Aktivasi Supabase hanya pada F4 sesuai prasyarat |
