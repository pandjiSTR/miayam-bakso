# Mie Ayam Bakso Pak Dodo
## Product Requirements Document • Versi 1.4

**Proyek mata kuliah E-Commerce · B2C · 14 Desember 2026**  
**Status** — Acuan desain dan pengembangan MVP. Desain beranda disepakati dalam satu halaman bergaya minimalis.

## 1. Tujuan dan batas proyek

Pelanggan bisa memesan makanan sesuai selera dari HP tanpa membuat akun. Pemilik yang bekerja sendiri bisa menerima pesanan, mencatat transaksi langsung, dan melihat penjualan dari satu dashboard.

Demo dinyatakan berhasil jika pelanggan bisa memesan dua porsi dengan isian berbeda, mengetahui total sebelum membayar, lalu melihat perubahan status dari admin. Transaksi kasir dan web harus muncul tepat satu kali dalam laporan. Semua pembayaran selama demonstrasi memakai data simulasi.

Di luar cakupan awal terdapat voucher, akun pelanggan, poin loyalitas, aplikasi kurir, pelacakan posisi kurir, payment gateway, pengiriman pesan otomatis, dan pembukuan laba rugi. Target biaya demo Rp0 selama penggunaan berada dalam kuota gratis.

## 2. Katalog awal

| Kode | Kategori | Nama | Harga satuan |
|---|---|---|---:|
| MA01 | Mi Ayam | Mi Ayam | Rp13.000 |
| MA02 | Mi Ayam | Mi Ayam Bakso Biasa | Rp16.000 |
| MA03 | Mi Ayam | Mi Ayam Bakso Urat | Rp17.000 |
| MA04 | Mi Ayam | Mi Ayam Bakso Jumbo | Rp32.000 |
| BK01 | Bakso | Bakso Biasa | Rp16.000 |
| BK02 | Bakso | Bakso Urat | Rp16.000 |
| BK03 | Bakso | Bakso Jumbo | Rp25.000 |
| MN01 | Minuman | Air Mineral | Rp3.000 |
| MN02 | Minuman | Teh Pucuk | Rp5.000 |

Admin mengelola kategori, nama, deskripsi, foto, harga, isian, dan ketersediaan. Produk habis tetap terlihat dengan label Habis dan tombol tambah nonaktif. Arsipkan produk yang pernah terjual agar riwayatnya tetap utuh.

### Isian dan kemasan

- Mi ayam memiliki mi ayam sebagai bahan utama dan sawi yang terpilih sejak awal. Pelanggan bisa menghapus sawi.
- Untuk bakso, pelanggan memilih Tanpa mi atau Dengan mi. Jika memilih Dengan mi, pilih minimal satu dari mi kuning, bihun, dan sohun. Ketiganya boleh digabung. Beralih ke Tanpa mi menghapus ketiga pilihan tersebut.
- Daftar isian gratis mencakup sawi, mi kuning, bihun, sohun, toge, bawang goreng, dan seledri. Semua isian yang tersedia pada produk bisa dipilih bersamaan. Admin mengatur pilihan awal per produk. Lihat asumsi di bagian 10.
- Kuah, sambal, dan pelengkap lain dikemas terpisah untuk pesanan bungkus. Tampilkan informasi ini sekali di detail makanan.
- Makan di tempat tidak memiliki pilihan kemasan. Untuk ambil sendiri dan diantar, plastik gratis menjadi pilihan awal. Paper bowl menambah Rp1.500 per porsi menurut asumsi awal. Minuman hanya memiliki pilihan jumlah.
- Setiap baris keranjang menyimpan produk, isian, kemasan, catatan, dan jumlah. Jumlah berlaku untuk porsi identik. Sediakan aksi **Tambah dengan isian berbeda**. Jangan gabungkan baris jika salah satu atribut berbeda.

## 3. Layanan dan perhitungan harga

| Layanan | Data yang diminta | Aturan |
|---|---|---|
| Makan di tempat | Nama atau nomor antrean | Tanpa nomor meja, ongkir, atau kemasan |
| Ambil sendiri | Nama dan WhatsApp | Tanpa ongkir atau minimum porsi |
| Diantar kurir toko | Nama, WhatsApp, titik tujuan, alamat dan patokan opsional | Minimal dua porsi makanan dan radius maksimal 4 km |

Toko menerima checkout pukul 12.00 hingga sebelum 20.00 WIB. Admin bisa menutup sementara, membuka manual, kembali ke jadwal, atau mematikan pengantaran saja. Toko tutup tetap menampilkan menu dan status pesanan lama. Tampilkan estimasi waktu persiapan yang diatur admin.

### Lokasi

Minta izin lokasi hanya setelah pelanggan memilih pengantaran dan mengetuk **Gunakan lokasi saya**. Sediakan pin manual sejak awal. Pelanggan mengonfirmasi titik akhir. Hitung radius garis lurus dengan Haversine dari koordinat toko ke pin. Gunakan jari-jari bumi 6.371.000 meter. Bandingkan jarak asli dalam meter sebelum membulatkan angka untuk tampilan.

| Jarak d dalam meter | Ongkir |
|---|---:|
| 0 ≤ d < 1.000 | Rp5.000 |
| 1.000 ≤ d < 2.000 | Rp8.000 |
| 2.000 ≤ d < 3.000 | Rp10.000 |
| 3.000 ≤ d ≤ 4.000 | Rp15.000 |
| d > 4.000 | Pengantaran tidak tersedia |

Jika titik terlalu jauh, tawarkan **Ubah titik** atau **Ambil sendiri** tanpa menghapus isi keranjang. Jika peta gagal atau koordinat toko belum ada, hentikan checkout pengantaran sampai jarak dapat diverifikasi. Admin membuka navigasi Google Maps dari koordinat pesanan. Rute jalan tidak mengubah tarif.

### Total

Simpan harga sebagai rupiah bulat. Jumlahkan harga produk dikali jumlah, tambahkan biaya kemasan setiap porsi, lalu ongkir sekali per pesanan. Minuman tidak dihitung untuk minimum pengantaran. Tidak ada biaya layanan.

| Contoh pesanan diantar sejauh 1,7 km | Nilai |
|---|---:|
| Mi Ayam Bakso Urat | Rp17.000 |
| Paper bowl satu porsi | Rp1.500 |
| Bakso Jumbo dengan plastik | Rp25.000 |
| Teh Pucuk | Rp5.000 |
| Subtotal termasuk kemasan | Rp48.500 |
| Ongkir | Rp8.000 |
| **Total** | **Rp56.500** |

Saat metode berubah, hitung ulang total dan hapus biaya yang tidak berlaku. Jika kembali ke mode bungkus, minta pelanggan memeriksa pilihan kemasan. Server memeriksa ulang harga, jam, stok, layanan, minimum, dan jarak sebelum menyimpan. Jika total berubah, minta persetujuan pelanggan atas angka baru.

## 4. Perjalanan pelanggan

1. **Beranda** menampilkan logo, status toko, jam layanan, tiga metode pemesanan, kategori, dan katalog. Tampilkan harga sebelum pelanggan membuka detail.
2. **Detail produk** terbuka dari bawah pada HP. Pelanggan memilih isian, kemasan, catatan, dan jumlah. Tombol tambah menampilkan harga baris secara langsung.
3. **Keranjang** menyediakan edit, duplikasi dengan isian baru, dan hapus. Jika kurang satu porsi, tampilkan “Tambah 1 porsi makanan lagi untuk diantar” serta pilihan ganti layanan.
4. **Checkout** meminta data sesuai layanan. Tampilkan rincian harga, tujuan, pilihan pembayaran, dan total sebelum tombol Buat pesanan.
5. **Konfirmasi** menyimpan pesanan sekali dan memberikan nomor pesanan serta tautan privat. Pembayaran digital langsung tersedia tanpa menunggu persetujuan admin.
6. **Status** menampilkan perkembangan pesanan dan pembayaran secara terpisah. Simpan tautan pesanan di perangkat ini. Jelaskan bahwa riwayat lokal bisa hilang saat data browser dihapus.

### 4.1 Detail produk

Panel muncul dari bawah tanpa mengubah posisi gulir katalog. Urutkan foto, nama, harga satuan, pilihan isian, kemasan, lalu catatan opsional. Tandai isian aktif dengan centang dan latar merah muda. Untuk bakso, tampilkan jenis mi hanya setelah pelanggan memilih **Dengan mi**. Untuk minuman, cukup tampilkan foto, nama, harga dan jumlah.

Pertahankan pengatur jumlah dan tombol **Tambah · Rp17.500** di bawah panel. Nominal mengikuti pilihan pelanggan. Contoh tersebut berlaku untuk satu Bakso Urat dengan paper bowl. Saat mengedit, gunakan **Simpan perubahan**. Menutup panel tanpa menyimpan mempertahankan baris asli.

### 4.2 Keranjang — /cart

Susunan layar dari atas ke bawah mengikuti urutan keputusan pelanggan.

1. **Keranjang** dan tombol kembali. Tampilkan pilihan **Di tempat**, **Ambil sendiri**, dan **Diantar** sesuai pilihan terakhir di katalog.
2. **Daftar pesanan.** Setiap baris memuat foto kecil, nama, harga baris termasuk kemasan, isian terpilih, kemasan dan catatan. Tampilkan aksi **Ubah**, **Tambah dengan isian berbeda**, **Hapus** serta pengatur jumlah. Mengubah jumlah hanya memengaruhi baris tersebut. Saat jumlah satu, gunakan Hapus untuk mengeluarkan item.
3. **Tambah menu** mengembalikan pelanggan ke katalog dengan keranjang tetap tersimpan. Jika keranjang kosong, tampilkan “Keranjang masih kosong” dan **Lihat menu**.
4. **Ringkasan biaya** memisahkan produk, kemasan, dan ongkir. Untuk pengantaran tanpa titik tujuan, tulis “Dihitung setelah pilih lokasi”. Jangan menampilkan Rp0 atau menyebut subtotal sebagai total akhir.
5. **Lanjut ke checkout** tetap terlihat di bawah layar. Tampilkan subtotal di samping tombol. Bila syarat pengantaran belum terpenuhi, tampilkan jumlah porsi makanan yang masih kurang serta pilihan **Tambah menu** atau **Ambil sendiri**.

### 4.3 Checkout — /checkout

Gunakan satu halaman yang bisa digulir. Tombol kembali membawa pelanggan ke keranjang tanpa menghapus isian yang masih relevan selama sesi. Letakkan pesan kesalahan tepat di bawah kolom terkait.

| Urutan | Bagian | Perilaku |
|---|---|---|
| 1 | Layanan | Tampilkan pilihan aktif dan aksi Ubah. Hitung ulang biaya saat layanan berubah. |
| 2 | Data pelanggan | Di tempat cukup nama singkat, WhatsApp opsional. Ambil sendiri dan diantar memerlukan nama dan WhatsApp. |
| 3 | Tujuan | Hanya untuk Diantar. Tampilkan peta, alamat lengkap wajib, dan patokan opsional. |
| 4 | Pesanan | Ringkas jumlah, isian dan kemasan per baris. Aksi Ubah membuka keranjang. |
| 5 | Pembayaran | Pilih satu metode aktif di antara QRIS, transfer bank dan tunai. Label tunai mengikuti layanan, yaitu Bayar di warung atau COD. |
| 6 | Rincian biaya | Cantumkan nilai produk, kemasan, ongkir jika berlaku, dan total akhir. |
| 7 | Konfirmasi | Tampilkan **Buat pesanan** beserta total di bagian bawah. Instruksi pembayaran baru muncul setelah pesanan tersimpan. |

#### Menentukan titik pengantaran

1. Sediakan **Gunakan lokasi saya** dan **Pilih di peta**. Jika akses lokasi ditolak, buka pilihan manual tanpa memaksa permintaan izin kedua.
2. Tampilkan penanda toko dan pin tujuan yang dapat dipindahkan. Setelah pin berhenti, tampilkan perkiraan radius dan tarif sesuai bagian 3. Jelaskan bahwa tarif memakai jarak garis lurus.
3. Setelah **Gunakan titik ini** ditekan, ringkas hasil sebagai “Radius 1,7 km · Ongkir Rp8.000” dengan aksi **Ubah titik**. Pindah pin membatalkan konfirmasi dan tarif lama hingga titik baru dikonfirmasi. Mengubah teks patokan tidak menggeser pin.
4. Jika di luar jangkauan, tampilkan “Titik ini di luar radius 4 km” dengan pilihan **Geser pin** dan **Ambil sendiri**. Jika perhitungan gagal, tampilkan **Coba lagi**. Jangan melanjutkan pengantaran dengan tarif lama.

#### Contoh dari detail produk hingga checkout

| Komponen | Nilai |
|---|---:|
| Mi Ayam, sawi, plastik, tanpa kecap | Rp13.000 |
| Bakso Urat, mi kuning, bihun, bawang goreng | Rp16.000 |
| Paper bowl untuk Bakso Urat | Rp1.500 |
| **Subtotal sebelum ongkir** | **Rp30.500** |
| Ongkir dalam radius 1,7 km | Rp8.000 |
| **Total diantar** | **Rp38.500** |

Jika pelanggan mengganti layanan menjadi Ambil sendiri, total menjadi Rp30.500. Jika memilih Di tempat, hilangkan kemasan dan ongkir sehingga total menjadi Rp29.000. Jangan kirim koordinat atau alamat untuk kedua layanan tersebut.

#### Saat pelanggan menekan Buat pesanan

Aktifkan tombol setelah semua data wajib valid dan biaya diketahui. Jelaskan syarat yang belum terpenuhi di dekat tombol. Selama menyimpan, tampilkan **Menyimpan…** dan cegah ketukan ulang. Jika koneksi putus sebelum hasil diterima, periksa permintaan yang sama sebelum mencoba kembali. Pertahankan keranjang sampai penyimpanan dikonfirmasi. Setelah berhasil, buka halaman privat pesanan dan kosongkan keranjang yang sudah dipesan.

### 4.4 Pembayaran dan WhatsApp — /order/:token

Tampilkan nomor pesanan, total, status pesanan dan status pembayaran di bagian atas. QRIS menyediakan **Unduh QRIS** dan **Salin nominal**. Transfer menampilkan bank, nama pemilik, nomor rekening, **Salin rekening** dan **Salin nominal**. Tunai menampilkan waktu pembayaran sesuai layanan tanpa tombol unggah bukti atau verifikasi pelanggan.

| Metode | Pekerjaan pelanggan | Pekerjaan admin |
|---|---|---|
| QRIS statis | Lihat atau unduh QRIS, masukkan nominal, kirim bukti via WhatsApp | Periksa pembayaran dan tandai lunas |
| Transfer | Salin rekening dan total, kirim bukti via WhatsApp | Periksa pembayaran dan tandai lunas |
| Tunai/COD | Bayar di warung atau saat diterima | Catat penerimaan uang |

Gunakan label **Simulasi pembayaran** dan QR contoh yang tidak dapat ditagih dalam demo. Sediakan tombol **Saya sudah bayar** untuk meminta verifikasi. Tombol itu tidak mengubah pembayaran menjadi lunas. Bukti dilampirkan pelanggan di WhatsApp. Tautan WhatsApp menyiapkan pesan berisi nomor, item, isian, kemasan, total, layanan dan lokasi jika diantar. Pelanggan menekan Kirim sendiri. Jika aplikasi gagal terbuka, sediakan salin ringkasan. Pesanan tetap ada di dashboard.

### 4.5 Status dan tindakan

| Layanan | Urutan normal |
|---|---|
| Di tempat dan ambil sendiri | Baru → Diproses → Siap → Selesai |
| Diantar | Baru → Diproses → Siap → Diantar → Selesai |
| Kasir langsung | Simpan setelah konfirmasi pembayaran → Selesai |

Pembayaran digital bergerak dari Belum dibayar ke Menunggu verifikasi lalu Lunas. Admin bisa mengembalikan ke Belum dibayar jika dana belum ditemukan. Tunai bisa diproses sebelum lunas. Untuk demo, mulai menyiapkan pesanan digital setelah admin menandai lunas. Penyelesaian memerlukan status lunas.

Admin dapat membatalkan pesanan aktif dengan alasan. Bila sudah lunas, tampilkan penanda Perlu pengembalian. Status Dikembalikan hanya setelah admin mengonfirmasi pengembalian manual. Simpan riwayat perubahan. Jangan menghapus pembayaran atau membatalkan otomatis hanya karena pelanggan keluar dari halaman.

## 5. Dashboard pemilik

Gunakan satu akun admin. Dahulukan daftar pesanan aktif saat warung buka. Lima menu cukup untuk seluruh pekerjaan.

| Menu | Tindakan utama |
|---|---|
| Ringkasan | Lihat omzet, volume, ongkir, grafik, dan filter periode |
| Pesanan | Lihat antrean terbaru, isian per porsi, kemasan, status, verifikasi, WhatsApp dan Maps |
| Kasir | Pilih produk, jumlah, di tempat atau bungkus, kemasan, lalu terima pembayaran |
| Produk | Kelola katalog, kategori, isian, harga, foto, dan tombol Habis |
| Pengaturan | Ubah profil, kontak, jam, status buka, estimasi, koordinat, tarif, minimum, kemasan, QRIS dan rekening |

Gunakan pembaruan realtime untuk pesanan masuk. Suara opsional saat dashboard aktif. Saat koneksi terputus, tampilkan status koneksi dan muat ulang antrean setelah tersambung.

### 5.1 Masuk dan berpindah layar

Di /admin tampilkan email, kata sandi, tombol tampilkan kata sandi dan **Masuk**. Setelah login, buka Pesanan saat warung buka atau masih ada pesanan aktif. Jika warung tutup dan antrean kosong, buka Ringkasan. Tempatkan **Keluar** di Pengaturan. Saat sesi kedaluwarsa, sembunyikan data pelanggan dan minta login ulang sebelum melanjutkan.

Pada HP, gunakan lima tab bawah sesuai urutan tabel dengan Kasir di tengah. Pada layar lebar, pindahkan navigasi ke sisi kiri. Bagian atas menampilkan status toko dan jumlah pesanan baru. Ketuk status toko untuk membuka kontrol layanan. Pesanan masuk tidak boleh menutup formulir atau mengalihkan layar kasir secara otomatis.

### 5.2 Pesanan — /admin/orders

**Antrean.** Tampilkan tab Aktif, Selesai dan Dibatalkan. Urutkan pesanan aktif dari yang paling lama menunggu. Sediakan pencarian nomor pesanan atau nama serta filter **Perlu verifikasi**. Jika kosong, tampilkan “Belum ada pesanan aktif” dan tombol **Buka kasir**.

**Kartu pesanan.** Baris pertama memuat nomor, nama atau nomor antrean, serta lama menunggu. Berikutnya tampilkan layanan, jumlah porsi, total, status bayar dan status pesanan. Beri satu tombol utama sesuai pekerjaan berikutnya. Jika ada pesanan baru, perbarui penghitung tanpa menggeser kartu yang sedang dibaca.

**Detail.** Buka panel penuh di HP atau panel kanan di desktop. Tampilkan tiap kombinasi isian secara terpisah. Letakkan jumlah, kemasan dan catatan dekat nama menu agar dapat dibaca saat menyiapkan makanan. Untuk pengantaran, tampilkan alamat, patokan, radius, ongkir dan **Buka Google Maps** dari pin yang dikonfirmasi. Tampilkan **WhatsApp** hanya jika nomor tersedia.

| Kondisi | Tindakan utama | Hasil |
|---|---|---|
| QRIS atau transfer belum dibayar | Lihat rincian pembayaran | Tampilkan nominal yang perlu diterima. Proses belum bisa dimulai. |
| Menunggu verifikasi | Periksa pembayaran | Cocokkan nominal dan transaksi. Pilih **Tandai lunas** atau **Dana belum masuk**. |
| Baru, pembayaran digital lunas atau tunai | Mulai siapkan | Status menjadi Diproses. |
| Diproses | Tandai siap | Status menjadi Siap. |
| Siap untuk pengantaran | Mulai antar | Status menjadi Diantar, termasuk untuk COD. |
| Siap di warung atau sudah diantar, tunai belum lunas | Terima tunai | Hitung kembalian dan simpan pembayaran pada nomor asal. |
| Sudah diserahkan dan lunas | Selesaikan | Catat waktu selesai lalu pindahkan ke riwayat. |

Letakkan **Batalkan pesanan** dalam menu tindakan lain. Tampilkan nomor dan total, minta alasan, lalu konfirmasi. Untuk transaksi lunas yang dibatalkan, pertahankan penanda **Perlu pengembalian** di tab Dibatalkan sampai pemilik mencatat pengembalian. Jangan memperlakukan pembatalan sebagai bukti dana sudah dikembalikan.

### 5.3 Kasir — /admin/pos

**Tujuan.** Pemilik dapat mencatat penjualan langsung tanpa mengetik identitas pembeli. Bedakan transaksi baru dari pembayaran pesanan yang sudah masuk melalui web.

1. **Pilih sumber.** Buka transaksi baru secara default. Sediakan **Bayar pesanan web** di atas katalog. Aksi ini mencari nomor pesanan, menampilkan rinciannya, lalu membuka pembayaran pada pesanan asli. Jika sudah lunas, tampilkan status tanpa tombol menagih lagi.
2. **Pilih layanan.** Gunakan **Di tempat** atau **Bungkus** untuk transaksi langsung. Simpan Bungkus sebagai Ambil sendiri dengan sumber Kasir. Tidak ada ongkir. Nama dan nomor HP opsional.
3. **Pilih produk.** Gunakan kategori dan tombol produk berisi nama singkat serta harga. Ketuk untuk menambah satu porsi standar. Jika pilihan wajib belum lengkap, misalnya jenis mi untuk bakso, buka panel ringkas sebelum memasukkan porsi. Produk habis tidak bisa ditambahkan.
4. **Periksa keranjang.** Ketuk baris untuk mengubah isian, catatan atau kemasan. Sediakan pengatur jumlah, hapus dan tambah dengan isian berbeda. Di HP, tombol tetap **Lihat pesanan · Rp…** membuka rincian. Di desktop, letakkan rincian di kanan katalog.
5. **Terima pembayaran.** Tampilkan total besar dan metode Tunai, QRIS atau Transfer. Pembayaran digital memerlukan konfirmasi pemilik setelah memeriksa dana. Untuk tunai, tampilkan kolom **Uang diterima**, tombol **Uang pas**, Rp20.000, Rp50.000 dan Rp100.000. Setiap tombol mengganti nominal sebelumnya.
6. **Simpan.** Aktifkan **Simpan transaksi** setelah pembayaran valid. Simpan transaksi langsung, rincian item dan pembayaran sekaligus dengan status Selesai dan Lunas. Tampilkan nomor, total, metode, kembalian jika tunai, dan tombol **Transaksi baru**. Pertahankan hasil sampai pemilik siap berpindah.

**Contoh kasir.** Dua Bakso Biasa dengan plastik berjumlah Rp32.000. Jika menerima Rp20.000, tampilkan “Kurang Rp12.000” dan nonaktifkan simpan. Jika menerima Rp50.000, tampilkan “Kembalian Rp18.000”. Untuk uang pas, tampilkan Rp0.

**Saat kasir terinterupsi.** Simpan keranjang sementara selama sesi agar pemilik bisa membuka Pesanan lalu kembali. Jangan masukkan draf ke laporan. Minta konfirmasi sebelum mengosongkan draf. Saat penyimpanan gagal, pertahankan isi dan nominal. Gunakan kunci permintaan yang sama saat mencoba kembali agar transaksi tidak tercatat dua kali.

### 5.4 Ringkasan — /admin/overview

Tampilkan periode **Hari ini** dalam WIB saat pertama dibuka. Letakkan omzet dan jumlah transaksi di atas, diikuti porsi, rata-rata transaksi dan ongkir. Gunakan rumus bagian 6. Tampilkan jumlah pesanan aktif sebagai pintasan ke antrean saat ini, terpisah dari angka historis.

Di bawah angka utama, tampilkan tren omzet, peringkat produk, metode pembayaran dan layanan. Pada HP susun vertikal. Tampilkan rincian transaksi sesuai periode di bawah grafik, lengkap dengan nomor, waktu selesai, sumber Web atau Kasir, metode, dan total. Ketuk baris untuk melihat rincian tanpa mengubah transaksi. Filter tanggal tidak mengubah antrean aktif.

### 5.5 Produk — /admin/products

Tampilkan kategori, foto kecil, nama, harga dan sakelar **Tersedia/Habis** di setiap baris. Pemilik bisa menandai habis tanpa membuka formulir. Jika penyimpanan gagal, kembalikan sakelar ke nilai terakhir yang tersimpan dan tampilkan **Coba lagi**.

Formulir **Tambah produk** dan **Edit produk** memuat kategori, nama, harga rupiah, deskripsi, foto dan ketersediaan. Untuk makanan, atur isian yang tersedia dan isian awal. Cegah pilihan awal yang tidak tersedia. Untuk minuman, sembunyikan pengaturan isian dan kemasan. Tampilkan pratinjau sebelum menyimpan. Perubahan harga berlaku untuk pesanan berikutnya. Pesanan tersimpan tetap menggunakan harga awal.

### 5.6 Pengaturan — /admin/settings

Dahulukan kontrol yang dipakai saat melayani pelanggan. Kelompokkan pengaturan lain dalam panel yang dapat dibuka satu per satu.

| Panel | Kontrol dan perilaku |
|---|---|
| Operasional | Ikuti jadwal, Buka manual, Tutup sementara, estimasi persiapan dan sakelar pengantaran. Tampilkan status efektif setelah disimpan. |
| Profil dan lokasi | Nama, logo, WhatsApp, alamat, pin toko dan jam layanan WIB. Pin toko menjadi titik awal kalkulasi jarak. |
| Pengiriman dan kemasan | Minimum porsi, batas radius, tarif per rentang dan biaya paper bowl. Tolak rentang yang tumpang tindih atau menyisakan celah. |
| Pembayaran | Metode aktif, QRIS contoh dan rekening demo. Tampilkan pratinjau instruksi pelanggan. Cegah checkout jika tidak ada metode aktif. |

Sediakan **Simpan perubahan** dan **Batal** per panel. Sebelum menutup toko atau mematikan pengantaran, tampilkan jumlah pesanan aktif yang masih perlu dilayani. Perubahan membatasi pesanan baru tanpa membatalkan pesanan yang sudah tersimpan.

## 6. Produk terlaris dan analytics

Gunakan transaksi web dan kasir dengan status Selesai sekaligus Lunas. Filter berdasarkan waktu selesai dalam zona Asia/Jakarta. Keluarkan transaksi batal dan pengembalian. Tampilkan angka nol dan keterangan saat data kosong.

| Indikator | Perhitungan |
|---|---|
| Omzet | Penjualan makanan, minuman, dan kemasan tanpa ongkir |
| Transaksi | Jumlah ID pesanan unik yang memenuhi syarat |
| Porsi | Jumlah unit makanan, tanpa minuman |
| Rata-rata transaksi | Omzet dibagi transaksi, Rp0 jika kosong |
| Ongkir | Total ongkir yang ditagihkan, terpisah dari omzet |

- **Badge Terlaris** muncul pada maksimal tiga makanan dengan jumlah porsi tertinggi selama 30 hari kalender hingga hari ini. Abaikan produk tanpa penjualan. Jika seri, urutkan berdasarkan kode produk. Jangan menambah bagian katalog khusus.
- **Ringkasan admin** menyediakan grafik area omzet, batang horizontal peringkat produk berdasarkan unit, serta dua diagram donat untuk jumlah transaksi per metode bayar dan layanan. Berikan nilai angka untuk setiap grafik.
- Filter Hari ini, Kemarin, 7 hari, 30 hari, dan tanggal kustom memengaruhi seluruh ringkasan admin. Filter ini tidak mengubah badge pelanggan. Gunakan batas awal hari pertama hingga sebelum awal hari setelah tanggal akhir.

## 7. Halaman dan desain

| Rute | Isi |
|---|---|
| / | Beranda, kategori, detail produk |
| /cart dan /checkout | Edit keranjang dan buat pesanan |
| /orders dan /order/:token | Riwayat lokal, pembayaran dan status privat |
| /info | Jam buka, alamat, kontak dan tarif |
| /admin | Login dan pengalihan sesuai sesi |
| /admin/overview dan /admin/orders | Ringkasan dan antrean |
| /admin/pos | Kasir |
| /admin/products dan /admin/settings | Katalog dan pengaturan |

**Beranda pelanggan.** Gunakan gaya minimalis modern dengan latar putih, teks hampir hitam, pemisah abu muda dan merah #B90000 untuk aksi utama serta penanda kategori aktif. Gunakan Plus Jakarta Sans dengan judul tebal dan isi reguler.

1. Buka dengan foto lebar mi ayam bakso, logo asli di kiri atas, status toko, jam layanan, nama warung, ringkasan layanan dan tombol merah **Lihat Menu ↓**. Sesuaikan keterangan pengantaran dengan status layanan.
2. Tombol menuju /#menu di halaman yang sama. Pelanggan juga dapat menggulir langsung. Gunakan transisi halus kecuali jika perangkat meminta pengurangan gerakan. Jangan ulangi banner, logo atau judul.
3. Awali bagian menu dengan pilihan Di tempat, Ambil sendiri dan Diantar. Di bawahnya tampilkan tab Semua, Mi Ayam, Bakso dan Minuman.
4. Gunakan grid dua kolom di HP. Setiap produk memiliki foto bersudut membulat, nama lengkap, harga dan tombol tambah. Mockup menampilkan empat contoh dengan foto ilustratif. Implementasi memuat kesembilan produk dan memakai foto asli saat tersedia.

Navigasi bawah berisi Beranda, Pesanan, dan Info Toko. Keranjang mengambang tampil saat berisi, memperlihatkan jumlah item dan subtotal tanpa menutupi navigasi.

**Admin.** Utamakan teks terbaca, angka rata kanan, status dengan teks dan warna, serta tombol tindakan yang mudah dijangkau. Uji lebar 360, 390, 768, dan 1280 px. Target sentuh minimal 44 px, fokus keyboard terlihat, label formulir jelas dan pesan kesalahan berada dekat input.

## 8. Arsitektur dan model data

React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Motion, Zustand dan Recharts. Leaflet menampilkan peta dengan data OpenStreetMap dan atribusi yang terlihat. Pilih penyedia tile yang sesuai untuk demo. Supabase menyediakan PostgreSQL, Auth admin, Storage foto, Realtime dan fungsi server. GitHub menyimpan kode. Vercel Git Integration menangani preview dan deployment akademik.

### 8.1 Struktur dan relasi Supabase

Rancangan ini untuk satu warung. Keranjang dan draf kasir berada di perangkat sampai pengguna mengirim transaksi. Pelanggan tamu tidak membutuhkan akun. Supabase Auth menyimpan identitas admin. PostgreSQL menjadi sumber data harga, ketersediaan, pesanan, pembayaran dan laporan.

**Konvensi.** Gunakan skema internal `private` untuk tabel bisnis. Semua tabel dengan kolom `id` memakai UUID sebagai primary key kecuali bila disebutkan lain. Setiap referensi ke kunci tabel lain adalah foreign key. Tanda `?` berarti boleh kosong. Gunakan `timestamptz` untuk waktu kejadian dan `Asia/Jakarta` untuk batas hari laporan. Nilai uang memakai `bigint` rupiah utuh dan tidak boleh negatif. Pilihan kode berikut disimpan sebagai `text` dengan batasan CHECK. Antarmuka menerjemahkan kode ke bahasa Indonesia.

#### Katalog dan isian

| Tabel | Kolom | Aturan |
|---|---|---|
| categories | id, name text, kind text, sort_order int | Nama unik. Jenis food atau drink. |
| products | id, category_id → categories.id, code text, name text, description text?, price bigint, photo_path text?, available boolean, archived_at timestamptz?, updated_at timestamptz | Kode unik dan tetap. Harga positif. Produk yang diarsipkan tidak bisa dibeli. |
| options | id, name text, group_name text | Nama unik. Kelompok noodle atau garnish. |
| product_options | product_id → products.id, option_id → options.id, default_selected boolean | Kunci gabungan kedua ID. Satu baris menandakan opsi diizinkan. |

Satu kategori memuat banyak produk. Satu isian dapat dipakai oleh banyak produk melalui product_options. Produk minuman tidak mempunyai baris isian. Mi ayam dasar melekat pada produk. Pilihan mi kuning, bihun dan sohun mewakili tambahan gratis. Untuk membedakan perilaku Bakso dan Mi Ayam tanpa membaca nama kategori, tambahkan `noodle_choice_required boolean` pada products, aktif untuk BK01–BK03 saja pada data awal.

#### Pengelola dan aturan toko

| Tabel | Kolom | Aturan |
|---|---|---|
| admins | user_id uuid → auth.users.id, active boolean | user_id sebagai primary key. Hanya pemilik aktif memiliki akses admin. |
| store_settings | id smallint, name text, logo_path text?, whatsapp text?, address text?, lat numeric(9,6)?, lng numeric(9,6)?, timezone text, opens_at time, closes_at time, mode text, eta_minutes int?, delivery_enabled boolean, min_food_qty int, paper_bowl_fee bigint, updated_at timestamptz | Tepat satu baris dengan id = 1. Mode scheduled, open atau closed. Minimum positif. Kedua koordinat harus lengkap jika pengantaran aktif. |
| delivery_rates | min_m int, max_m int, fee bigint | min_m sebagai primary key, max_m lebih besar dari min_m. Nilai max_m tertinggi menjadi batas radius. |
| payment_methods | method text, enabled boolean, qr_path text?, bank_name text?, account_name text?, account_number text? | method sebagai primary key, terdiri dari qris, transfer dan cash. Simpan nomor rekening sebagai teks agar angka nol awal tidak hilang. |

Simpan semua rentang ongkir sekaligus. Kunci baris pengaturan selama perubahan, urutkan rentang mulai 0 dan pastikan batas akhir setiap baris sama dengan batas awal berikutnya. Batas atas hanya inklusif pada rentang terakhir. Bila validasi gagal, pertahankan seluruh tarif sebelumnya. Saat admin mengaktifkan QRIS atau transfer, periksa kelengkapan data demo yang sesuai.

#### Pesanan, pembayaran dan riwayat

| Tabel | Kolom | Aturan |
|---|---|---|
| orders | id, order_no text, channel text, service text, status text, created_at timestamptz, completed_at timestamptz?, updated_at timestamptz | order_no unik dari sequence server. channel web atau pos. service dine_in, pickup atau delivery. |
| order_items | id, order_id → orders.id, product_id → products.id, product_name text, kind text, unit_price bigint, qty int, noodle_choice text?, selected_options jsonb, note text?, packaging text, packaging_unit_fee bigint | Setidaknya satu baris per pesanan. qty positif. Kemasan none, plastic atau paper_bowl. |
| payments | order_id uuid → orders.id, method → payment_methods.method, status text, amount bigint, cash_received bigint?, verified_at timestamptz?, refunded_at timestamptz? | order_id sebagai primary key. Tepat satu pembayaran per pesanan. amount sama dengan tagihan. |
| order_events | id, order_id → orders.id, actor text, admin_id uuid? → admins.user_id, event_type text, old_value text?, new_value text, reason text?, created_at timestamptz | Hanya tambah kejadian. Aktor guest, admin atau system. Wajib alasan saat batal. Jangan menyimpan token atau kontak. |

Kolom tambahan berikut masih bagian dari **orders**.

| Kelompok | Kolom | Ketentuan |
|---|---|---|
| Kontak | customer_name text?, phone text? | Wajib sesuai layanan di bagian 3. Untuk POS keduanya opsional. |
| Tujuan | address text?, landmark text?, lat numeric(9,6)?, lng numeric(9,6)?, distance_m double precision? | Hanya untuk delivery. Alamat, titik dan jarak wajib saat diantar. Periksa lintang −90 hingga 90 dan bujur −180 hingga 180. Jarak harus valid, terbatas dan tidak negatif. |
| Nilai transaksi | subtotal_produk bigint, packaging_fee bigint, delivery_fee bigint, total bigint | Total sama dengan jumlah tiga komponen. Ongkir nol untuk dine_in dan pickup. |
| Akses dan pengulangan | token_hash bytea? unik, idempotency_key uuid unik, request_hash bytea | Token wajib untuk web dan kosong untuk POS. Kunci pengulangan tidak memberi hak membaca pesanan. |

Satu orders mempunyai banyak order_items, tepat satu payments dan satu atau lebih order_events. Setiap item menyimpan nama, jenis, harga, pilihan isian berupa daftar ID dan nama, serta biaya kemasan saat pembelian. Untuk bakso, noodle_choice bernilai with atau without. Produk lain memakai nilai kosong. Jangan menggabungkan baris yang berbeda isian. Hindari penghapusan berantai dari katalog ke transaksi. Pertahankan catatan admin lama dengan menonaktifkan akunnya.

### 8.2 Aturan transaksi dan status

**Checkout web.** Satu panggilan fungsi PostgreSQL menangani seluruh penulisan berikut dalam satu transaksi.

1. Periksa kunci permintaan dan sidik data pesanan. Jika sudah berhasil, ikuti aturan pengulangan di bawah sebelum memeriksa harga terbaru.
2. Baca dan kunci pengaturan, metode pembayaran dan produk yang dipilih dalam urutan ID tetap. Periksa jam, mode toko, ketersediaan, pilihan isian, jumlah, layanan dan kemasan. Seluruh perubahan tarif harus menggunakan kunci pengaturan yang sama.
3. Hitung subtotal produk dari jumlah dikali harga satuan, lalu hitung kemasan per porsi. Untuk delivery, hitung jumlah makanan dan radius Haversine dari koordinat tersimpan. Gunakan jarak sebelum pembulatan untuk memilih tarif. Abaikan harga dan jarak buatan klien. Jika rincian harga berbeda dari yang disetujui pelanggan, kembalikan rincian terbaru untuk dikonfirmasi ulang.
4. Simpan orders berstatus new, seluruh item, pembayaran unpaid dan kejadian awal. Jika satu langkah gagal, batalkan seluruh penulisan. Kirim nomor pesanan dan ringkasan setelah transaksi berhasil.

**Pengulangan aman.** Perangkat membuat satu UUID permintaan dan satu token rahasia acak 32 byte sebelum checkout web. Pertahankan keduanya saat koneksi putus. Server menyimpan hash SHA-256 token dan hash permintaan yang dinormalisasi. Untuk kunci yang sama, periksa kecocokan isi serta token atau identitas kasir sebelum mengembalikan transaksi lama. Jika berbeda, tolak tanpa mengungkap data pemesan. Tangani dua permintaan serentak melalui batasan unik dan pembacaan ulang hasil tersimpan. Setelah pelanggan mengubah isi dan menyetujui harga baru, gunakan kunci baru.

**Status internal.** Jalur web mengikuti bagian 4.5. Pesanan memakai new → preparing → ready → completed. Sisipkan delivering setelah ready hanya untuk pengantaran. Pembatalan mengubah pesanan aktif ke cancelled. Pembayaran digital mengikuti unpaid → pending_review → paid atau kembali ke unpaid saat verifikasi gagal. Tunai berjalan dari unpaid ke paid. Pembatalan yang sudah dibayar mengubah paid menjadi refund_due, lalu refunded setelah konfirmasi manual.

**Tindakan admin.** Kunci pesanan dan pembayaran sebelum mengubah status. Periksa status lama yang diharapkan dan tolak tindakan yang sudah kedaluwarsa. Simpan perubahan dan riwayat dalam transaksi yang sama. Isi completed_at tepat saat selesai. Tolak penyelesaian jika belum lunas. Untuk POS langsung, buat completed dan paid sekaligus. Untuk pembayaran pesanan web lewat kasir, perbarui payments pada ID asal. Nominal tunai harus menutup tagihan. Kembalian hanya nilai tampilan dan tidak menambah omzet.

### 8.3 Kontrak fungsi dan hak akses

Gunakan Edge Functions untuk permintaan tamu dan aksi admin. Buka skema API terbatas untuk fungsi yang dipanggil server. Batasi akses langsung ke skema internal. Nama berikut menjadi acuan implementasi.

| Operasi | Pemanggil | Masukan dan hasil |
|---|---|---|
| get_catalog | Publik | Katalog, pilihan aktif, status toko, metode tersedia, tarif dan badge. Jangan mengirim rekening, token atau data pembeli. |
| quote_delivery | Tamu | Titik tujuan dan isi keranjang menghasilkan jarak, kelayakan dan tarif sementara. Tidak membuat transaksi. |
| create_order | Tamu | Keranjang, layanan, data pelanggan, metode, harga yang disetujui, kunci permintaan dan token. Menghasilkan satu pesanan web. |
| get_guest_order | Pemegang token | Cocokkan hash token. Kembalikan status, ringkasan dan instruksi pembayaran milik satu pesanan. |
| report_payment | Pemegang token | Hanya pembayaran digital aktif yang belum dibayar dapat diajukan untuk verifikasi. |
| list_orders, get_admin_order | Admin aktif | Antrean terfilter atau detail berdasarkan ID. |
| set_order_status, set_payment_status | Admin aktif | ID, status lama, tindakan dan alasan bila diperlukan. Catat perubahan. |
| create_pos_sale | Admin aktif | Keranjang langsung, layanan, metode, uang diterima bila tunai dan kunci permintaan. Kembalikan nomor dan kembalian. |
| save_catalog, save_settings | Admin aktif | Validasi kategori, produk, isian, profil, tarif dan metode. Batasi kolom sesuai aksi. |
| get_sales_summary | Admin aktif | Periode WIB menghasilkan angka, grafik dan daftar transaksi bagian 6. |

- Aktifkan Row Level Security (RLS) pada tabel bisnis. Cabut izin langsung yang tidak diperlukan dari PUBLIC, anon dan authenticated. Identitas login saja tidak memberi hak admin. Periksa JWT dan keanggotaan admins yang aktif pada setiap operasi admin. Jangan menerima identitas aktor dari badan permintaan.
- Batasi EXECUTE fungsi server pada peran yang membutuhkannya. Utamakan SECURITY INVOKER. Bila fungsi memerlukan SECURITY DEFINER, tetapkan search_path kosong, nama objek lengkap dan izin minimum. Kunci server tidak boleh masuk ke bundle Vite. Fungsi yang memakai hak server wajib memeriksa izin pemanggil sebelum mengakses transaksi.
- Gunakan tautan status privat di perangkat pelanggan. Jangan memasukkan token ke pesan WhatsApp, log, atau analitik. Kirim token ke API melalui header, hilangkan dari bilah alamat setelah disimpan lokal dan gunakan kebijakan no-referrer pada halaman status. Jika token tidak cocok, kembalikan pesan umum.
- Untuk Realtime, publikasikan INSERT order_events saja dengan izin baca dan kebijakan RLS khusus admin aktif. Saat ada kejadian, muat ulang daftar terkait. Setelah koneksi pulih, ambil ulang antrean dari server. Pelanggan memperbarui status melalui get_guest_order saat halaman aktif.
- Gunakan bucket foto produk yang dapat dibaca publik dan hanya ditulis admin. Pisahkan QRIS demo dalam bucket privat. Kirim akses sementara untuk metode yang dipilih. Bukti pembayaran tetap melalui WhatsApp.

### 8.4 Indeks dan laporan

| Indeks yang diusulkan | Kegunaan |
|---|---|
| orders(status, created_at) | Antrean per status dan waktu tunggu |
| orders(completed_at) untuk status completed | Rekap berdasarkan rentang waktu |
| order_items(order_id, product_id) | Detail dan agregasi penjualan produk |
| order_events(order_id, created_at) | Riwayat satu pesanan |
| products(category_id, available) | Katalog berdasarkan kategori |

Manfaatkan indeks unik yang sudah dibuat oleh primary key dan UNIQUE. Untuk laporan, pilih pesanan selesai dan lunas terlebih dahulu. Hitung omzet dan ongkir sekali per ID. Agregasikan porsi serta peringkat dari baris item secara terpisah agar pesanan dengan beberapa item tidak menggandakan total. Gunakan awal hari pertama hingga sebelum awal hari setelah tanggal akhir dalam WIB. Badge memakai hari ini dan 29 hari sebelumnya, terlepas dari filter admin.

### 8.5 Urutan implementasi dan data demo

1. Buat skema, tabel, relasi, batasan dan indeks melalui migrasi berurutan. Terapkan kebijakan akses sebelum membuka API.
2. Buat fungsi transaksi, laporan, kebijakan Storage dan publikasi Realtime. Daftarkan pemilik demo melalui Auth lalu hubungkan ID-nya ke admins. Jangan menaruh kata sandi dalam migrasi.
3. Isi tiga kategori, sembilan produk bagian 2, tujuh isian, empat rentang ongkir bagian 3, tiga metode bayar dan satu pengaturan toko. Gunakan jam 12.00–20.00 WIB, minimum dua porsi dan biaya paper bowl Rp1.500 sesuai asumsi. Matikan pengantaran sampai titik demo tersedia.
4. Pisahkan data simulasi dari data operasional. Jalankan ulang pengisian berdasarkan kode unik tanpa menduplikasi produk atau menimpa konfigurasi pemilik. Gunakan data transaksi uji terpisah.
5. Verifikasi hak tamu dan admin, transaksi bersamaan, batas ongkir serta rekap sebelum menghubungkan antarmuka. Daftar uji di bagian 9 merupakan kriteria penerimaan yang perlu dijalankan saat implementasi.

**Rujukan teknis Supabase** — [Data API dan grants](https://supabase.com/docs/guides/api/securing-your-api), [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), [Database Functions](https://supabase.com/docs/guides/database/functions), [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).

## 9. Uji penerimaan

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| U01 | Pesan dua Bakso Urat dengan isian berbeda | Dua baris berbeda di keranjang, dashboard dan ringkasan WhatsApp |
| U02 | Pilih semua jenis mi lalu ubah ke Tanpa mi | Harga sama, tidak ada mi tersimpan |
| U03 | Satu makanan dan dua minuman untuk diantar | Checkout ditahan sampai ada dua porsi makanan |
| U04 | Jarak 999, 1.000, 2.000, 3.000, 4.000, 4.001 meter | Berturut-turut Rp5.000, Rp8.000, Rp10.000, Rp15.000, Rp15.000, ditolak |
| U05 | GPS ditolak | Pin manual tetap tersedia |
| U06 | Ubah contoh Rp56.500 menjadi makan di tempat | Total Rp47.000, ongkir dan kemasan hilang |
| U07 | Checkout pukul 11.59, 12.00, 19.59, 20.00 WIB sesuai jadwal | Ditolak, diterima, diterima, ditolak |
| U08 | Produk habis atau harga berubah sebelum checkout | Validasi ulang dan minta pembaruan keranjang |
| U09 | Tekan Buat pesanan dua kali lalu tutup WhatsApp | Satu pesanan tersimpan, pembayaran belum otomatis lunas |
| U10 | Checkout QRIS atau transfer | Instruksi langsung tampil, hanya admin dapat mengonfirmasi lunas |
| U11 | Kasir menerima Rp50.000 untuk dua Bakso Biasa plastik | Kembalian Rp18.000, satu transaksi Rp32.000 |
| U12 | Selesaikan contoh Rp56.500 dan transaksi U11 pada hari yang sama | Omzet Rp80.500, ongkir Rp8.000, 2 transaksi, 4 porsi, rata-rata Rp40.250 |
| U13 | Minuman paling laris, ada pesanan batal dan belum lunas | Badge hanya untuk makanan yang memenuhi syarat |
| U14 | Tamu membuka admin atau menebak nomor pesanan | Data privat tidak terlihat |
| U15 | Admin menonaktifkan pengantaran | Ambil sendiri dan makan di tempat tetap tersedia |
| U16 | Database kosong atau koneksi terputus | Bedakan belum ada data dari kegagalan memuat, sediakan coba lagi |
| U17 | Ketuk Lihat Menu atau gulir manual | Keduanya menuju pilihan layanan dan katalog yang sama tanpa pindah halaman atau banner kedua |
| U18 | Buka keranjang contoh bagian 4.3 sebelum memilih titik | Subtotal Rp30.500 dan ongkir belum ditentukan |
| U19 | Konfirmasi 1,7 km lalu pindah pin ke 4,1 km | Total awal Rp38.500, tarif lama hilang dan pengantaran diblokir |
| U20 | Ubah pesanan contoh bagian 4.3 menjadi Ambil sendiri lalu Di tempat | Total Rp30.500 lalu Rp29.000, tanpa data tujuan |
| U21 | Simpan pesanan COD | Halaman status menjelaskan bayar saat diterima tanpa permintaan bukti |
| U22 | Koneksi putus setelah server menyimpan pesanan | Coba lagi membuka pesanan yang sama tanpa transaksi ganda |
| U23 | Pesanan web masuk saat pemilik mengisi transaksi kasir | Penghitung bertambah tanpa menutup kasir. Draf tetap ada setelah berpindah tab. |
| U24 | Bayar pesanan web tunai lewat pencarian nomor di kasir | Pembayaran melekat pada ID asli. Nomor yang sudah lunas tidak dapat ditagih ulang. |
| U25 | Tagihan Rp32.000, pilih Rp20.000 lalu Rp50.000 | Simpan diblokir saat kurang Rp12.000, kemudian kembalian Rp18.000. |
| U26 | Dana QRIS belum ditemukan saat verifikasi | Status kembali ke Belum dibayar dan pesanan belum dapat diproses. |
| U27 | Batalkan pesanan aktif yang sudah lunas | Alasan tercatat dan penanda pengembalian tetap ada sampai dikonfirmasi manual. |
| U28 | Tandai menu habis lalu ubah harga produk lain | Katalog mengikuti perubahan dan harga transaksi lama tetap sama. |
| U29 | Simpan rentang ongkir yang tumpang tindih | Tampilkan kesalahan pada rentang terkait dan pertahankan tarif lama. |
| U30 | Pilih periode Kemarin ketika ada pesanan aktif hari ini | Grafik dan transaksi mengikuti periode, antrean tetap menampilkan pesanan aktif saat ini. |
| U31 | Salah satu item gagal disimpan | Tidak tersisa pesanan, pembayaran atau kejadian parsial |
| U32 | Dua checkout serentak memakai kunci, token dan isi identik | Hanya satu pesanan dan pembayaran tercatat |
| U33 | Gunakan kunci lama dengan isi atau token berbeda | Permintaan ditolak tanpa membocorkan pesanan lama |
| U34 | Pengguna login tanpa keanggotaan admin aktif | Daftar pesanan, kejadian realtime dan aksi kasir tidak bisa diakses |
| U35 | Ubah harga satuan dan ongkir dari perangkat pelanggan | Server menghitung ulang dan meminta konfirmasi jika berbeda |
| U36 | Dua tab admin menyelesaikan pesanan yang sama | Waktu selesai dan kejadian penyelesaian hanya tercatat sekali |
| U37 | Satu transaksi banyak item selesai pukul 00.00 WIB | Omzet dan ongkir dihitung sekali pada hari baru, porsi sesuai jumlah makanan |
| U38 | Jalankan data awal dua kali di lingkungan uji | Tetap ada sembilan produk, tiga kategori dan empat rentang ongkir |

## 10. Asumsi dan masukan sebelum implementasi

| Hal yang belum ditetapkan | Usulan untuk prototipe |
|---|---|
| Hari libur | Buka setiap hari sesuai jam layanan hingga admin mengubahnya |
| Kemasan | Rp1.500 per porsi makanan yang memakai paper bowl |
| Mi ayam | Sawi aktif, enam isian lain opsional dan nonaktif sejak awal |
| Bakso | Minta pilihan mi secara eksplisit, pelengkap awal kosong |
| Makan di tempat | Nama singkat, WhatsApp opsional, nomor antrean otomatis |
| Pesanan belum dibayar | Pembatalan manual, tanpa batas waktu otomatis |
| Materi demo | Gunakan foto ilustratif dan data contoh berlabel sampai aset asli tersedia |

Alamat dan koordinat toko, kontak, QRIS serta rekening belum ditetapkan. Jangan mengarang nilai resmi. Logo acuan berasal dari berkas Red Circle Chicken Noodle Logo(1).png.

## 11. Urutan pengerjaan

1. Terapkan beranda satu halaman pada layar HP. Uji apakah pengguna bisa menemukan Mi Ayam Bakso Urat, mengubah isian dan melihat total dengan cepat.
2. Buat prototipe detail, keranjang, checkout dan status. Uji perubahan layanan dan pilihan kemasan.
3. Bangun model data, validasi server, autentikasi dan antrean admin. Hubungkan kasir dan analytics.
4. Jalankan U01–U38, dokumentasikan hasil, lalu demonstrasikan alur pelanggan dan admin di lingkungan akademik.
