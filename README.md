# Asesmen Merdeka 🎓

Aplikasi web untuk mengelola **semua jenis asesmen sekolah sesuai Kurikulum Merdeka**: input nilai, ujian online dari soal PDF, sampai **nilai rapor yang dihitung otomatis**. Tampilannya 3D dan warnanya bisa diganti.

## Unduh file siap unggah

**[dist/asesmen-siap-unggah.zip](dist/asesmen-siap-unggah.zip)** — isi folder `asesmen/` untuk diekstrak di `public_html`. Panduan: [dist/CARA-PASANG.md](dist/CARA-PASANG.md).

## Fitur

| Menu | Istilah lama | Keterangan |
|---|---|---|
| Asesmen Diagnostik (AD) | Pretest / Tes Awal | Kognitif (nilai, dipetakan ke Paham Utuh / Sebagian / Belum Paham) atau non-kognitif (kategori, mis. gaya belajar). Tidak masuk rapor. |
| Asesmen Formatif (AF) | Kuis / Latihan | Nilai + catatan umpan balik. Bisa dihitung ke rapor atau tidak (diatur di Pengaturan). |
| Sumatif Lingkup Materi (SLM) | Ulangan Harian / PH | Bisa banyak per semester, ditandai Tujuan Pembelajaran (TP). |
| Sumatif Tengah Semester (STS) | UTS / PTS | |
| Sumatif Akhir Semester (SAS) | UAS / PAS | Untuk semester ganjil. |
| Sumatif Akhir Tahun (SAT) | PAT / UKK | Untuk semester genap. |
| **Rekap Nilai Rapor (Total)** | | Semua komponen dalam satu tabel: nilai akhir, predikat, ketercapaian KKTP, peringkat, dan deskripsi capaian otomatis. Ada tab Rapor Tengah Semester dan Akhir Semester. |
| Leger Semua Mapel | | Nilai akhir semua mapel per murid, beserta jumlah, rata-rata, dan peringkat. |
| Bank Soal & Unggah PDF | | Soal di PDF diubah otomatis ke format web, lalu bisa dikerjakan murid secara online dan dinilai otomatis. |

### Penghitungan nilai (bisa diubah di Pengaturan)
- **Nilai Akhir Semester** = 50% rata-rata SLM + 25% STS + 25% SAS/SAT (Formatif bisa ikut dihitung kalau diaktifkan)
- **Nilai Tengah Semester** = 50% rata-rata SLM + 50% STS
- Kalau ada komponen yang belum diisi, bobotnya dibagi ulang ke komponen yang ada, dan nilainya ditandai **⚠ sementara**.
- Ketuntasan memakai **KKTP** (bawaan 75). Di bawah KKTP → *Remedial*, nilai ≥ 90 → *Pengayaan*.
- Nilai remedial dibatasi paling tinggi sama dengan KKTP (bisa dimatikan).
- Predikat A/B/C/D dan batas nilainya bisa diubah.
- **Deskripsi capaian** disusun dari nilai per TP, misalnya: *"Ananda Budi menunjukkan penguasaan yang baik dalam … Perlu bimbingan dalam …"*

### Unggah soal PDF, format apa pun
Pengenal soal menerima berbagai gaya penulisan:
- Penomoran `1.` `1)` `(1)` `No. 1` `Soal 1:`
- Pilihan `A.` `a)` `(A)`, satu per baris maupun sebaris (`A. 3  B. 4  C. 5`)
- Bagian `I. PILIHAN GANDA`, `II. ISIAN`, `III. URAIAN`, `Benar atau Salah`
- Kunci jawaban: `Jawaban: B`, `Kunci: C`, pilihan bertanda `*`, atau bagian **KUNCI JAWABAN** di akhir (juga per bagian `I. 1. b 2. c …`)
- Skor per soal: `(skor 10)`, `[5 poin]`
- PDF dua kolom, kop sekolah, nomor halaman, serta sub-pernyataan `1) 2) 3)` di dalam soal
- PDF hasil scan dibaca dengan OCR (Tesseract.js, perlu internet)

Setelah diunggah, hasilnya tampil di editor **berdampingan dengan halaman PDF aslinya**. Jenis soal, kunci, poin, dan gambar bisa diperiksa dan diubah sebelum disimpan.

Penilaian otomatis: pilihan ganda dan benar/salah dicocokkan langsung. Isian singkat tidak membedakan huruf besar/kecil, menerima beberapa jawaban (`Jakarta / Nusantara`), dan memaafkan salah ketik ringan. Untuk uraian, aplikasi memberi saran skor dari kata kunci, lalu guru mengoreksinya.

### Tampilan
- Kartu 3D yang miring mengikuti kursor, tombol timbul, kubus berputar, grafik batang 3D, dan latar dengan bentuk 3D yang melayang
- 8 pilihan warna siap pakai, warna bebas lewat penggeser, mode terang/gelap, pengatur kedalaman efek 3D, dan opsi mematikan animasi
- Semua warna diturunkan dari satu warna dasar, jadi tetap serasi dan nyaman dilihat
- Responsif (HP/tablet), dan tabel bisa dicetak atau diekspor ke Excel/CSV

## Fitur versi server (Node.js + MySQL)
- **Login guru**. Akun pertama otomatis menjadi admin, dan admin bisa menambah akun guru lain. Semua guru memakai data sekolah yang sama.
- **Data tersimpan di MySQL** dan bisa dibuka dari laptop, HP, atau komputer sekolah mana pun. Setiap perubahan tersimpan otomatis (indikator *Tersimpan di server* ada di pojok kiri bawah).
- **Ujian online dari HP murid masing-masing**: guru menekan *Buka Ujian* dan mendapat **token** 6 huruf. Murid membuka `/ujian.html`, memasukkan token, memilih nama, dan mengisi NIS.
  - Nilai dihitung di server (kunci jawaban tidak pernah dikirim ke HP murid) dan langsung masuk ke daftar nilai guru.
  - Ada pilihan timer, acak urutan soal per murid, dan sembunyikan nilai dari murid.
  - Murid tidak bisa mengumpulkan dua kali. Jawaban tersimpan sementara di HP murid kalau halamannya tertutup.
- Kalau aplikasi dibuka tanpa server (hosting statis biasa), aplikasi tetap jalan dalam **mode lokal** seperti sebelumnya, dengan data tersimpan di browser.

## Tampilan "Galaksi" (v5)
- **Halaman utama** bertema malam galaksi: latar gelap berbintang, judul tebal huruf besar, tombol pil, mockup laptop & HP, serta maskot orisinal **Kubi** (robot kubus) dan objek 3D melayang.
- **Aplikasi guru** memakai tata letak tiga kolom:
  - **rel ikon bulat** di kiri untuk berpindah bagian (Utama, Asesmen, Kuis Seru, Bank Soal, Nilai Akhir, Lainnya),
  - **daftar menu** dari bagian yang dipilih,
  - **panel pengguna** di bawah.
  Di HP, rel dan menu tampil sebagai panel geser lewat tombol ☰.
- Tema bawaan adalah **Galaksi** (gelap). Tema lain, mode terang, dan warna bebas tetap bisa dipilih di *Pengaturan & Tema*.
- Font yang dipakai **Unbounded** (judul) dan **Plus Jakarta Sans** (teks), keduanya berlisensi SIL Open Font License. File font disimpan lokal di `public/fonts/` beserta lisensinya.
- Semua ilustrasi dan maskot adalah buatan sendiri (SVG di `public/js/art.js`), bukan aset merek lain.

## Tampilan HP seperti aplikasi (PWA)
- **Bisa dipasang ke layar utama HP**: ikon Kubi, terbuka layar penuh tanpa bilah alamat, dan layar pembuka bertema galaksi.
  - Di Android, muncul ajakan **"Pasang aplikasi"**.
  - Di iPhone, ditampilkan petunjuk *Bagikan → Tambah ke Layar Utama*.
  - Ada dua aplikasi: **Asesmen** (guru, `app.html`) dan **Kuis Seru** (murid, `kuis.html`).
- Di HP, navigasi memakai **bilah tab bawah**: Beranda · Asesmen · Kuis · Soal · Lainnya. Tab *Asesmen* dan *Lainnya* membuka **lembar menu** dari bawah, yang bisa digeser ke bawah untuk menutup.
- Jendela isian tampil sebagai lembar dari bawah. Kolom isian berukuran 16px sehingga iPhone tidak zoom otomatis, dan area aman (notch) diperhitungkan.
- **Service worker** (`sw.js`) menyimpan kerangka aplikasi supaya tetap terbuka saat sinyal lemah. Data dari `/api/` tidak pernah disimpan di cache dan selalu diambil langsung dari server. Kalau tidak ada koneksi, tampil `offline.html`.
- PWA membutuhkan **HTTPS**. Di cPanel biasanya sudah otomatis lewat AutoSSL.

## Mode Siang & Malam
- **Tombol ☀️/🌙** ada di aplikasi guru (pojok kanan atas dan layar masuk), halaman utama, halaman Kuis Seru, dan halaman ujian murid.
- **Mode Siang**: langit biru dengan matahari dan awan, kartu putih, teks gelap. **Mode Malam**: galaksi berbintang.
- **🌗 Otomatis** di *Pengaturan & Tema* mengikuti pengaturan terang/gelap HP atau laptop.
- Pilihan diingat di perangkat (`localStorage`). Untuk guru, pilihan juga **tersimpan di akun**, jadi ikut terpakai saat login di perangkat lain. Akun yang belum pernah memilih memakai pilihan yang dibuat di layar masuk.
- Ada preset tema baru **Langit Siang**.

## Musik & suara (Kuis Seru / Mode Ujian)
- **9 musik latar orisinal** yang dibangkitkan langsung di browser (Web Audio, `public/js/music.js`). Tidak ada file musik dan tidak memakai lagu pihak lain.
  - **Cocok untuk ujian**: 🧘 Fokus Tenang · 🎧 Lo-fi Belajar · 🎹 Piano Pagi · 🌧️ Hujan Rintik · 🌿 Pagi di Hutan · 🪐 Luar Angkasa.
  - **Untuk permainan**: 🏆 Semangat Juara · 🕹️ Arkade Ceria · 🎸 Santai Ceria.
- **Musik otomatis menyala.** Di jendela pembuatan kuis/ujian ada sakelar **🎵 Musik latar di HP murid** yang bawaannya **NYALA**. Kalau tidak dimatikan, musik langsung berbunyi di HP murid begitu murid masuk. Bawaannya *Fokus Tenang* untuk ujian dan *Semangat Juara* untuk permainan, dan bisa dipilih dengan contoh suara.
- Sakelar **🔊 Putar juga di layar guru** (bawaannya nyala untuk permainan dan mati untuk ujian) langsung memutar musik di laptop/proyektor saat layar kuis terbuka.
- Pilihan terakhir guru diingat untuk kuis berikutnya.
- **Murid** bisa mengganti musik, mengatur volume, atau mematikannya lewat tombol **🎵** di HP-nya. Pilihan itu berlaku untuk kuis tersebut saja, dan kuis berikutnya kembali mengikuti pengaturan guru. Volume diingat. Efek suara benar/salah (mode permainan) juga bisa dimatikan.
- **Layar guru/proyektor**: tombol **🎵 Musik** memutar musik dari laptop guru, misalnya saat menunggu murid bergabung.
- Musik mulai setelah murid menekan tombol (aturan browser) dan berhenti otomatis saat kuis/ujian selesai.

## 17 jenis soal (v5.5)

📘 Panduan lengkap setiap jenis soal: menu **Panduan Jenis Soal** di aplikasi (dengan contoh yang bisa dicoba) atau [docs/PANDUAN-JENIS-SOAL.md](docs/PANDUAN-JENIS-SOAL.md).

Soal bisa diunggah dari PDF **atau dibuat langsung** di Bank Soal → **＋ Tambah Soal (17 jenis)**.

| Jenis | Cara murid menjawab (dioptimalkan untuk HP) | Penilaian | Kuis Permainan |
|---|---|---|---|
| Pilihan Ganda | ketuk satu pilihan | otomatis | ✓ |
| Pilihan Ganda Kompleks | ketuk semua yang benar | otomatis, nilai sebagian | ✓ |
| Benar / Salah | ketuk Benar/Salah | otomatis | ✓ |
| Isian Singkat | ketik jawaban (alternatif `a/b`, toleran salah ketik) | otomatis | ✓ |
| Jawaban Angka | ketik angka, bisa ada toleransi ± | otomatis | ✓ |
| Menjodohkan | ketuk kiri lalu pasangan kanan | otomatis, per pasangan | ✓ |
| Mengurutkan | susun dengan ▲ ▼ | otomatis, per posisi | ✓ |
| Mengelompokkan | ketuk item lalu ketuk kategorinya | otomatis, per item | ✓ |
| Seret ke Kalimat | ketuk kata lalu bagian kosong — tulis `[[jawaban]]` di soal | otomatis, per bagian | ✓ |
| Pilihan dalam Kalimat | pilih kata di kotak — tulis `[[benar\|salah\|salah]]` | otomatis, per kotak | ✓ |
| Titik pada Gambar | ketuk bagian gambar (guru menandai area benar) | otomatis | ✓ |
| Label Gambar | pilih label untuk tiap penanda bernomor | otomatis, per label | ✓ |
| Uraian | ketik jawaban panjang | saran skor + koreksi guru | – |
| Menggambar | gambar/tulis tangan di kanvas | koreksi guru | – |
| Rekam Suara | rekam jawaban lisan (maks. 30–120 detik) | koreksi guru | – |
| Polling / Survei | pilih salah satu | tidak dinilai | ✓ |
| Slide Materi | membaca materi | tidak dinilai | ✓ |

- Semua jenis dipakai di **Mode Ujian** (Kuis Seru), **ujian token** (ujian.html), dan **ujian di perangkat guru**.
- Dari PDF otomatis dikenali: pilihan ganda kompleks (kunci `A, C` atau tulisan "jawaban lebih dari satu") dan bagian **Jodohkan** (butir `1. Kiri   a. Kanan` digabung jadi satu soal menjodohkan).
- Penilaian dihitung **di server** (PHP & Node) dengan aturan yang sama seperti di browser, kunci tidak pernah dikirim ke HP murid, dan urutan pilihan/pasangan diacak per murid.
- Gambar & rekaman jawaban murid disimpan di tabel `media` (dibuat otomatis) dan hanya bisa dibuka guru sekolah tersebut di halaman Koreksi.

## Aplikasi Android (APK) (v5.16)

- File siap pasang: **`unduh/asesmen-merdeka.apk`** (ikut di zip). Di website ada bagian **"Pasang di HP sebagai aplikasi"** (tombol unduh + QR), dan di HP Android muncul ajakan **Unduh**. iPhone/iPad memakai "Tambah ke Layar Utama" (PWA).
- Aplikasi membuka `https://arahai.com/asesmen/` layar penuh. Unggah berkas/foto, kamera & mikrofon, unduh Excel/CSV/PDF (tersimpan di folder Download), cetak (kartu ujian, rapor), dan tombol Kembali berfungsi. Link WhatsApp/telepon dibuka di aplikasinya; link `arahai.com/asesmen/...` bisa dibuka langsung di aplikasi.
- Isi website tetap dari server, jadi **pembaruan website langsung terlihat di aplikasi tanpa perlu memasang ulang APK**.
- Kode sumber di folder `android/`. Membangun ulang: siapkan Android SDK, salin kunci ke `android/keystore/` (`asesmen-release.jks` + `keystore.properties`, **tidak** disimpan di GitHub), naikkan `appVersionCode` di `android/gradle.properties`, lalu `cd android && ./gradlew assembleRelease`. Alamat website bisa diubah di `appUrl`.
- **Simpan baik-baik file kunci (keystore)**: pembaruan APK harus ditandatangani kunci yang sama, kalau tidak HP menolak memperbarui aplikasi.

## Riwayat Perubahan, Cadangan Server & Keamanan Login (v5.42)

**Riwayat Perubahan** (menu Akun & Pengaturan → 🕘 Riwayat Perubahan; tombol 🕘 Riwayat di setiap halaman nilai)
- Dicatat otomatis: perubahan nilai (sebelum → sesudah, per murid), presensi & keterangan, isian data rapor (wali, deskripsi, catatan), murid ditambah/dikeluarkan/diubah, penghapusan asesmen/kelas/paket soal/dll beserta nilai yang ikut terhapus, pembuatan & pemulihan cadangan, serta aktivitas login.
- Setiap catatan berisi nama guru, waktu, perangkat, dan alamat IP. Perubahan beruntun ≤10 menit pada data yang sama digabung agar ringkas.
- Saring per jenis, guru, tanggal, atau cari nama murid/judul; unduh ke Excel (CSV). Disimpan 2 tahun dan tidak bisa diubah guru.

**Cadangan & Ekspor** (Pengaturan → Data)
- 📦 Ekspor Data Lengkap (ZIP): `cadangan-lengkap.json` + `murid.csv`, `nilai.csv`, `presensi.csv` siap dibuka di Excel.
- ☁️ Cadangan di server: otomatis mingguan (6 terakhir), manual (10 terakhir), dan cadangan pengaman otomatis sebelum setiap pemulihan/impor. Bisa diunduh atau dipulihkan satu klik (ketik PULIHKAN).

**Keamanan Login** (Akun Saya → 🔐 Keamanan Akun)
- Verifikasi dua langkah dengan Google/Microsoft Authenticator (TOTP) + 8 kode cadangan sekali pakai; opsi "percayai perangkat ini 30 hari".
- Daftar perangkat yang sedang masuk (perangkat, IP, waktu masuk & aktif terakhir), keluarkan satu atau semua perangkat lain.
- Email pemberitahuan saat login dari perangkat baru (bila email akun terisi); aktivitas keamanan tercatat.
- Pemilik platform dapat mengatur ulang verifikasi dua langkah guru yang kehilangan HP (Panel Pemilik → 👥).
- Tabel baru `audit_log`, `backups`, `mfa_tickets`, `mfa_trust` serta kolom tambahan pada `sessions` dan `users` dibuat otomatis; data lama tidak diubah.

## Bank Soal Komunitas & Latihan Adaptif (v5.41)

**Bank Soal Komunitas** (menu Soal → 🌐 Bank Soal Komunitas, mode server)
- Guru membagikan paket soal (min. 3 soal yang dinilai otomatis) beserta mapel, fase/kelas, topik, dan deskripsi. Nama boleh disamarkan ("Guru Indonesia"). Wajib mencentang pernyataan bahwa soal adalah karya sendiri/boleh dibagikan.
- Guru lain dapat mencari (judul, topik, penyusun, sekolah), menyaring per mapel & jenjang (SD/SMP/SMA), mengurutkan (terbaru, terpopuler, disukai), mempratinjau seluruh soal, lalu **mengambil salinan** ke Perpustakaan Soal → folder "Dari Komunitas". Salinan bebas diubah; paket asli tidak berubah.
- Suka, jumlah diambil, dan laporan (paket otomatis disembunyikan bila dilaporkan oleh 3 sekolah berbeda). Tab "Dibagikan Saya" untuk memperbarui atau menarik paket.
- Panel Pemilik → tab 🌐 Komunitas untuk moderasi (sembunyikan, tampilkan, hapus).
- Tabel baru `community_sets` dan `community_marks` dibuat otomatis; tidak ada data lama yang diubah.

**Latihan Adaptif** (Kelas Online → Tugas → centang "🧠 Latihan adaptif")
- Soal muncul satu per satu; jawaban benar → soal berikutnya lebih sulit, salah → lebih mudah. Murid langsung melihat benar/salah dan kuncinya.
- Tingkat kesulitan soal: diatur guru (Mudah/Sedang/Sulit), atau otomatis dari data jawaban murid sebelumnya, atau dari urutan soal.
- Nilai = 60% ketepatan + 40% tingkat kesulitan yang dicapai; tingkat akhir Dasar / Cakap / Mahir. Nilai masuk ke rekap dan remedial otomatis seperti tugas biasa.

## Arsip Semester, Naik Kelas & Perangkat Ajar Lengkap (v5.40)

- **🗄️ Arsip & Naik Kelas** (menu Nilai & Rapor, khusus admin):
  - **Arsip nilai** menyimpan potret permanen per kelas: nilai akhir, predikat, deskripsi capaian, kehadiran, dan catatan wali kelas. Arsip tidak berubah walau data diubah kemudian. Leger arsip bisa dicetak (A4 mendatar) atau diunduh sebagai CSV.
  - **Riwayat murid** menampilkan nilai lintas semester (dicari dengan nama, NIS, atau NISN) beserta tren naik/turun, dan bisa dicetak.
  - **Pindah semester:** Ganjil → Genap dalam satu klik. Semua kelas diarsipkan otomatis lebih dulu.
  - **Kenaikan kelas:** nama kelas dan fase baru disarankan otomatis (VII A → VIII A, 4B → 5B). Kelas akhir (6, 9, 12) disarankan lulus. Murid yang tinggal kelas atau belum lulus dipilih per kelas. Sebelum diproses, ditampilkan ringkasan. Setelah diproses, tahun ajaran berganti.
  - Asesmen dan nilai lama tidak dihapus.
- **🧾 Perangkat Ajar Lengkap:** per kelas, mapel, dan tahun ajaran. Isinya:
  - CP
  - ATP dengan alokasi JP dan semester (ada tombol "Bagi rata")
  - Prota
  - Promes, dengan grid minggu yang bisa diklik dan susun otomatis
  - Rincian minggu efektif (dihitung dari kalender, minggu libur bisa ditandai)
  - KKTP (interval dan predikat)
  - Rencana asesmen
  - Lampiran modul ajar AI

  Semuanya dicetak sebagai satu paket berisi sampul, lembar pengesahan, dan daftar isi. Promes otomatis dicetak landscape.
- Penyimpanan: jenis dokumen baru `arsip` dan `perangkat` (tabel `docs`, tanpa perubahan skema). Guru yang dibatasi mapel hanya dapat melihat dan menulis arsip yang berisi mapelnya sendiri.

## Langkah Awal, Kebijakan Privasi & Statistik Pemakaian (v5.39)

- **Langkah Awal** di Beranda guru baru: 7 langkah (identitas sekolah, kelas & murid, TP, soal, asesmen & nilai, kelas online, rapor) yang otomatis tercentang sesuai data. Bisa disembunyikan dan dimunculkan lagi dari *Pengaturan & Tema → Panduan & Privasi*.
- **Kebijakan Privasi & Syarat Layanan** (`privasi.html`) mengacu pada UU No. 27/2022 (PDP): peran sekolah sebagai pengendali data, perlindungan data murid, pihak ketiga (hosting, pembayaran, AI, email), hak pengguna. Ditautkan dari halaman depan, formulir daftar, Pengaturan, dan portal orang tua. Kontak diambil dari pengaturan Pemilik.
- **Statistik pemakaian** (Panel Pemilik → 📊 Statistik): jumlah akun, guru aktif 7/30 hari, konversi berbayar, pendapatan; grafik guru aktif & pendaftaran harian (30 hari) serta pendapatan bulanan (12 bulan); status langganan; pemakaian tiap fitur; guru paling aktif; dan daftar akun yang segera berakhir lengkap dengan tombol WhatsApp untuk tindak lanjut. Hanya angka agregat — isi data guru/murid tidak dibuka.

## Paket Sekolah & Projek P5/Kokurikuler (v5.38)

- **Paket Sekolah**: satu pembayaran untuk banyak guru. Pemilik membuat paket di *Panel Pemilik → Harga & Rekening* dengan kolom **Jumlah guru** > 0 (0 = paket perorangan). Koordinator (kepala sekolah/operator) membeli paket di menu **Langganan**, lalu membagikan **kode gabung** (bisa via WhatsApp) ke rekan guru. Guru memasukkan kode di menu Langganan → langganannya langsung aktif mengikuti paket. Koordinator melihat kuota terpakai, ringkasan aktivitas tiap guru (kelas, murid, asesmen, materi — tanpa membuka data pribadi guru), bisa mengganti kode, dan mengeluarkan guru. Pemilik dapat membuat/mengatur paket sekolah secara manual (kuota, masa aktif, hentikan).
- **Projek P5 & Kokurikuler** (menu Nilai & Rapor): pilih kerangka *Projek P5* (6 dimensi + elemen + sub-elemen) atau *Kokurikuler* (8 dimensi profil lulusan), atur tema, kelas, dan kalimat target capaian. Nilai tiap murid dengan sekali ketuk (BB → MB → BSH → SB), isi satu kolom sekaligus, dan buat **catatan proses otomatis** dari capaian. Cetak **Rapor Projek** A4 per murid (beberapa projek sekaligus) lengkap dengan kop, keterangan tingkat pencapaian, dan tanda tangan orang tua, wali kelas, serta kepala sekolah.
- Tabel baru `school_groups` serta kolom `tenants.group_id` & `payments.seats` dibuat otomatis; data lama tidak diubah.

## Jadwal Ujian, Sertifikat QR & Simulasi ANBK (v5.37)

- **Jadwal & Kalender Ujian** (menu Ujian & Kuis): kalender bulanan + agenda, jenis ujian berwarna (Harian, STS, SAS, SAT, ANBK, Praktik), filter per kelas, ekspor `.ics` (Google Calendar/HP), dan cetak jadwal resmi berkop sekolah + tanda tangan kepala sekolah. Jadwal 2 minggu ke depan tampil di beranda guru, dan jadwal kelas otomatis muncul di portal murid & orang tua.
- **Sertifikat & Piagam** (perlu server): penerima dari daftar kelas, juara otomatis dari nilai asesmen, atau ketik manual; 3 tema (Klasik Emas, Modern Biru, Ceria) ukuran A4 landscape. Setiap lembar punya **kode unik + QR** — dipindai ke `cek.html?k=KODE` untuk memastikan keasliannya (tanpa login). Sertifikat bisa dicetak ulang atau dicabut, dan tampil di portal murid & orang tua.
- **Simulasi ANBK**: saat membuat Ujian, pilih "Tampilan ujian → Simulasi ANBK". Murid mendapat layar mirip ujian berbasis komputer: konfirmasi data peserta, ukuran font soal, sisa waktu, tombol Ragu-ragu, dan panel Daftar Soal berwarna.
- Tabel baru `certificates` dibuat otomatis; tidak ada data lama yang diubah.

## AI Asisten Guru (v5.36)

Menu **✨ AI Asisten Guru** (versi server) memakai AI Claude untuk pekerjaan administrasi guru. Semua hasil AI adalah **draf** yang tetap diperiksa dan disunting guru.

- **📘 Modul Ajar** — isi mapel, kelas/fase, topik, JP & jumlah pertemuan → modul lengkap format Kurikulum Merdeka + Pembelajaran Mendalam: informasi umum, identifikasi (murid, materi, dimensi profil lulusan), CP/TP, pemahaman bermakna, pertanyaan pemantik, kerangka pembelajaran, **langkah kegiatan per pertemuan dengan waktu** (pendahuluan–inti–penutup, label memahami/mengaplikasi/merefleksi), asesmen awal–proses–akhir, rubrik, pengayaan & remedial, refleksi, tanda tangan, dan lampiran **LKPD siap cetak**, bahan bacaan, glosarium, pustaka. Dokumen tampil sebagai halaman A4 rapi; bisa **disunting langsung** (klik teksnya), **dicetak/PDF**, dan **diunduh ke Word**. Modul tersimpan di "Modul Saya".
- **❓ Buat Soal** — PG, PG kompleks, benar/salah, isian, uraian (maks. 40 soal) dengan kunci, pembahasan, dan level (mudah/sedang/HOTS). Simpan sebagai paket soal baru atau tambahkan ke paket yang ada. Di editor Bank Soal ada tombol **✨ Buat dengan AI**.
- **📝 Bantu Koreksi** — tombol **✨ Saran Nilai AI** di jendela Koreksi jawaban ujian mengisi skor saran setiap soal uraian beserta alasan & umpan balik untuk murid. Ada juga cek cepat satu jawaban.
- **🗒️ Deskripsi Rapor** — AI menulis deskripsi capaian per murid dari nilai per TP; setelah **Terapkan ke Rapor**, deskripsi dipakai di Rekap Nilai, Cetak Rapor, dan e-Rapor (bisa dikembalikan ke deskripsi otomatis).

**Pengaturan (pemilik platform):** Panel Pemilik → Harga & Rekening → kartu **AI Asisten Guru**: aktifkan, masukkan kunci API Claude (dari console.anthropic.com), dan atur kuota permintaan per sekolah per bulan. Kunci disimpan di server dan tidak pernah dikirim ke browser. **Privasi:** nama/data pribadi murid tidak dikirim ke AI (koreksi hanya teks soal & jawaban; rapor memakai kode anonim). Tabel baru `ai_usage` dan `ai_docs` dibuat otomatis; data lama tidak diubah.

## Pembayaran otomatis + Ajak Teman (v5.35)

- **Pembayaran otomatis** lewat **Midtrans (Snap)** atau **Xendit (Invoice)**: QRIS dinamis, Virtual Account bank, e-wallet, dan kartu. Langganan **langsung aktif** tanpa mengunggah bukti.
  - Pemilik mengaktifkannya di **Panel Pemilik → Harga & Rekening → ⚡ Pembayaran Otomatis**: pilih layanan, mode Sandbox/Produksi, isi kunci, lalu pasang **URL notifikasi** yang ditampilkan di dasbor Midtrans/Xendit.
  - Kunci disimpan di server dan tidak pernah dikirim ke browser.
  - Keamanan: notifikasi diperiksa tanda tangannya (Midtrans: SHA-512 dengan Server Key; Xendit: callback token), jumlah harus cocok, dan pemrosesan aman bila notifikasi datang berulang.
  - Saat guru kembali dari halaman pembayaran, aplikasi juga menanyakan status langsung ke gateway, sehingga tetap berjalan walau webhook terlambat.
  - Pembayaran manual (QRIS statis/transfer + bukti) tetap tersedia. Tagihan otomatis tidak menumpuk di daftar verifikasi pemilik.
- **Ajak Teman (referal)**:
  - Setiap guru punya kode dan tautan ajakan (`index.html?ref=KODE`) di menu Langganan, lengkap dengan tombol bagikan WhatsApp dan statistik.
  - Yang diajak mendapat bonus masa coba dan **diskon pembayaran pertama**. Kode juga bisa dimasukkan saat membayar.
  - Pengajak mendapat **hari gratis** setelah temannya berlangganan.
  - Besaran hadiah diatur pemilik (bawaan: diskon 10%, +7 hari coba, +30 hari untuk pengajak). Hadiah hanya diberikan sekali per teman, dan kode sendiri tidak bisa dipakai.

## Poin, Lencana & Papan Juara (v5.34)

- Menu baru **Utama → Poin & Papan Juara**. Poin dihitung **otomatis** dari data yang sudah ada, jadi tidak ada data lama yang diubah:
  - tugas Kelas Online: +10, ditambah nilai÷10, dan +3 bila dikumpulkan sebelum batas waktu;
  - materi: +5 bila selesai, +2 bila dibuka;
  - setiap nilai penilaian: nilai÷10;
  - setiap hari hadir: +1;
  - diskusi: +2, maksimal 30;
  - poin bonus dari guru.
- 6 level: 🌱 Pemula → 🧭 Penjelajah → ⚔️ Pejuang Ilmu → ⭐ Bintang → 🏆 Juara → 👑 Legenda.
- 11 lencana: Langkah Pertama, Rajin Banget, Tepat Waktu, Nilai Sempurna, Bintang Kelas, Pantang Menyerah, Kutu Buku, Aktif Bertanya, Selalu Hadir, Juara Kelas, Apresiasi Guru.
- Guru melihat podium 3 besar dan tabel rincian poin per murid. Guru juga bisa memberi **💖 poin bonus** (termasuk minus, dengan alasan) ke beberapa murid sekaligus, membatalkannya lewat riwayat, mengekspor ke Excel, mencetak, dan menyembunyikan papan juara dari siswa.
- Siswa melihat level dan poinnya di beranda Kelas Online, serta tab **🏆 Prestasi** berisi lencana (yang belum didapat tampil terkunci beserta caranya), asal poin, dan papan juara 10 besar. Konfeti muncul saat mendapat lencana baru.
- Orang tua melihat level, poin, dan lencana anak di Portal Orang Tua.

## Pengumuman & Diskusi kelas (v5.33)

- Menu baru **Utama → Pengumuman & Diskusi**. Guru menulis **📢 pengumuman** (bisa ke beberapa kelas sekaligus, bisa **📌 disematkan**) atau **💬 mengajak diskusi**, lengkap dengan templat cepat dan opsi langsung **membagikan ke grup WhatsApp**.
- Siswa melihat pengumuman di atas beranda **Kelas Online**, plus tab baru **💬 Kelas** (titik merah bila ada tulisan baru) untuk bertanya dan membalas. Di setiap materi/tugas ada kolom **Tanya-jawab** khusus.
- Guru melihat semua tulisan per kelas (filter: pengumuman, dari siswa, di materi/tugas), peringatan **"pertanyaan belum dibalas"**, lencana **"N baru"** di menu, dan jumlah tulisan baru di tiap tombol kelas. Halaman memperbarui diri tiap 20 detik.
- Moderasi: sembunyikan/tampilkan tulisan siswa, hapus, ubah tulisan sendiri, dan sakelar **"Siswa boleh bertanya & membalas"** per kelas. Kata kasar otomatis disamarkan, siswa dibatasi 15 kiriman per 10 menit dan hanya bisa menghapus tulisannya sendiri.
- Pengumuman juga tampil di **Portal Orang Tua**. Saat data sekolah dipisah per guru, pengumuman & diskusi kelasnya ikut disalin.

## Portal Orang Tua + kirim lewat WhatsApp (v5.32)

- Menu baru **Utama → Portal Orang Tua**. Setiap murid otomatis punya **tautan rahasia** (`ortu.html#…`) — orang tua tidak perlu login dan hanya bisa melihat data anaknya (hanya-baca).
- Halaman orang tua: rata-rata nilai vs KKTP, jumlah penilaian tuntas, persentase kehadiran, tugas Kelas Online yang belum dikerjakan; daftar nilai tiap penilaian (Tuntas / Perlu perbaikan), rekap Hadir-Sakit-Izin-Alpa + tanggal tidak hadir, status tugas, capaian kompetensi rapor (bila guru sudah membuka Cetak Rapor), tombol **Hubungi guru lewat WhatsApp** dan **Simpan PDF**.
- Guru mengisi **nomor WA orang tua** langsung di tabel atau **📋 Tempel nomor WA** sekaligus dari Excel/Dapodik (dicocokkan dengan nama, atau sesuai urutan).
- Pilihan isi pesan: **Rekap nilai & kehadiran**, **Hasil satu penilaian**, **Hanya yang di bawah KKTP**, atau **Pesan bebas/pengumuman** (`{nama}`, `{kelas}`). Tautan portal disisipkan otomatis.
- **💬 WA** per murid, atau **📤 Kirim berurutan** untuk satu kelas (pratinjau pesan, Kirim/Lewati, bilah kemajuan). Kolom **Dibuka ortu** menunjukkan berapa kali & kapan orang tua membuka portal. **↻** mengganti tautan bila tersebar.
- Server: tabel baru `parent_links` (dibuat otomatis), endpoint `parent-links` (guru) dan `ortu/{token}` (publik, dibatasi percobaan).
- Perbaikan: predikat rapor dikirim sebagai huruf (mis. `A`) + `predikatNama` di API e-Rapor.

## Peringkat langsung ujian token (v5.31.3)

- Tombol **🏆 Tonton Peringkat Langsung** di panel Token ujian (saat ujian dibuka) dan **🏆 Peringkat Langsung** di menu Ujian Berjalan.
- Menampilkan urutan murid secara langsung (diperbarui tiap 3 detik, perpindahan urutan beranimasi): status *Mengerjakan* (dengan lama mengerjakan), *Selesai*, *Menunggu*, *Belum masuk*; batang kemajuan soal terjawab, jumlah benar, poin sementara, medali 🥇🥈🥉, tanda ▲ saat naik peringkat, dan jumlah keluar halaman (anti-nyontek).
- **Tampilkan poin** bisa dimatikan untuk ditayangkan ke murid lewat proyektor: nilai disembunyikan dan urutan menurut siapa selesai lebih dulu lalu jumlah soal terjawab. **⛶ Layar penuh** menyembunyikan menu; opsi **Bunyi** saat ada murid selesai.
- Halaman masuk dirapikan: *Lupa password* jadi tombol kapsul; bagian **Kamu siswa?** berisi dua kartu tombol (🏫 Kelas Online · 📝 Ujian & Kuis); *Halaman utama* & nomor versi jadi tombol kecil di bawah.
- Tautan teks bergaris di halaman siswa (Kelas Online, Gabung Ujian/Kuis), tombol video materi, dan kaki halaman utama (WhatsApp, email, Gabung, Masuk Siswa/Guru, Lupa Password) diganti tombol kapsul berikon.
- Endpoint baru: `exam-live` (guru). Poin sementara dihitung dari draf jawaban yang tersimpan otomatis dari HP murid.

## Menu baru yang lebih rapi (v5.31.2)

- Ikon menu diganti ikon garis (SVG) yang seragam & tajam di semua HP/laptop, berwarna per kelompok: **Utama** (biru), **Asesmen** (ungu), **Ujian & Kuis** (merah muda), **Bank Soal** (hijau toska), **Nilai & Rapor** (oranye), **Akun & Pengaturan** (biru muda).
- Susunan baru: Kartu Ujian, Absensi Ujian & Kartu Panitia pindah ke **Ujian & Kuis**; Akun/Langganan/Pengaturan dikumpulkan di **Akun & Pengaturan**; label "Baru" yang menumpuk dihapus. Bilah bawah HP: Beranda · Asesmen · Ujian · Soal · Menu.
- Tautan ajakan bergaris bawah (mis. "Pilih paket langganan →") kini berupa tombol kapsul berwarna dengan panah beranimasi; tautan di dalam teks bergaris putus-putus yang rapi.
- Bilah ikon kiri kini berlabel (Asesmen · Ujian · Soal · Nilai · Akun). **Klik ikon → muncul panel berisi semua menu kelompok itu beserta namanya**; pilih salah satu untuk membuka halaman (Esc / klik di luar untuk menutup).
- Kartu Langganan (Sekolah/Akun guru, Status, Aktif sampai) tidak lagi tertimpa ikon pojok; nama panjang dibatasi 2 baris.
- Akun guru individu tidak lagi melihat fitur bersama: filter "Milik saya / Guru lain" di Perpustakaan Soal, Dashboard Sekolah (Kepsek), dan teks "guru lain". Menu "Akun Guru" menjadi **Akun Saya**.

## Akun guru individu, pemisahan data sekolah & integrasi e-Rapor (v5.31)

- **1 langganan = 1 guru = 1 mapel.** Pendaftaran baru ("Daftar Guru") meminta nama, asal sekolah, dan mapel yang diampu. Guru hanya melihat & menyimpan data mapelnya; server menolak data mapel lain. Tombol tambah akun guru lain hanya ada di ruang kerja pemilik. Pemilik dapat menambah mapel sebuah akun lewat panel pemilik (👥).
- **Maksimal 2 perangkat per akun.** Masuk di perangkat ketiga otomatis mengeluarkan perangkat terlama.
- **Pemisahan data sekolah lama (panel pemilik → 👥 → ✂ Pisahkan jadi akun guru).** Setiap guru mendapat ruang kerja & langganan sendiri (masa aktif sama) berisi salinan kelas & murid, asesmen + nilai + jawaban ujian, paket soal, tugas Kelas Online, jurnal, presensi, dan pengaturan. **Data asli tidak dihapus** — disimpan sebagai *Arsip*; foto & gambar lama tetap tampil. Bila ada data yang tidak cocok dengan mapel/guru mana pun, pemilik diminta memilih guru penerimanya sehingga tidak ada data yang tertinggal diam-diam. Paket soal tanpa pemilik & tanpa mapel ikut ke semua guru.
- **Sekolah lama berisi satu guru**: panel pemilik → Kelola → 👥 Guru & mapel → **🔁 Jadikan akun guru**. Akun langsung menjadi langganan guru (nama sekolah dicatat sebagai asal sekolah); semua data tetap di tempat, tidak disalin atau dihapus. (v5.31.1)
- **Menghentikan langganan** (⏹ di panel pemilik) hanya mengunci akun; semua data tetap tersimpan dan kembali normal saat diaktifkan lagi.
- **API e-Rapor (hanya-baca).** Guru membuat *Kunci API* di menu Akun → 🔗 Integrasi e-Rapor. Kirim lewat header `X-API-Key: er_…` (atau `?key=`):
  - `GET api/erapor/kelas` — kelas & murid (id, nama, NIS, NISN)
  - `GET api/erapor/nilai?kelas=ID` — nilai akhir, predikat & deskripsi capaian per murid per mapel (dikirim otomatis saat menu Cetak Rapor dibuka)
  - `GET api/erapor/kehadiran?kelas=ID[&dari=YYYY-MM-DD&sampai=YYYY-MM-DD]` — hadir, sakit, izin, alpa
- Kolom baru dibuat otomatis saat pertama dibuka: `users.mapel`, `tenants.kind/school/split_from/erapor_key`.

## Ruang tunggu ujian token bermusik (v5.30.3)

- Pilihan baru di panel token: **⏳ Murid menunggu guru menekan Mulai** (otomatis aktif saat ujian dibuka; bisa dimatikan).
- Murid yang sudah mencentang petunjuk menekan **Saya Siap ✋** lalu masuk **ruang tunggu**: maskot beranimasi, jumlah teman yang sudah siap, tips bergantian, dan **musik latar** (Santai, Arkade, Lo-fi, Alam — bisa dimatikan & diatur volumenya; dibangkitkan di browser, tanpa file musik).
- Guru melihat daftar murid di ruang tunggu (diperbarui tiap 4 detik) dan menekan **▶ Mulai Ujian Sekarang** → semua HP murid menghitung mundur 3-2-1 dengan bunyi, musik berhenti, soal terbuka serentak. Waktu ujian tiap murid dihitung sejak soal terbuka.
- Murid yang datang setelah ujian dimulai langsung mengerjakan. Kuis Seru dan Mode Ujian sudah memiliki ruang tunggu sendiri sejak sebelumnya.
- Endpoint baru: `exam/{token}/wait` (murid), `exam-lobby` (guru).

## Perbaikan pembaca kunci jawaban (v5.30.2)

- Di bagian *KUNCI JAWABAN*, baris lanjutan jawaban uraian yang diawali kata seperti "benar …" tidak lagi dianggap judul bagian *Benar/Salah* (sebelumnya sisa kalimat kunci uraian bisa terpotong). Judul bagian di kunci kini harus pendek dan berupa judul yang jelas.

## Tutup & Kumpulkan Otomatis (v5.30.1)

- Saat guru menekan **■ Tutup Ujian** (di halaman asesmen atau *Ujian Berjalan*), muncul daftar murid yang masih mengerjakan. Jawaban terakhir mereka yang tersimpan di server **dinilai & dikumpulkan otomatis**, lalu ujian ditutup. Murid yang belum mulai tidak ikut dikumpulkan.
- **Waktu habis saat HP murid mati/offline**: draf yang durasinya sudah lewat (+90 detik) otomatis dikumpulkan saat guru membuka aplikasi atau murid mengecek status.
- HP murid mengecek status setiap ±20 detik: bila ujian ditutup, layar langsung berganti ke *"Ujian sudah ditutup oleh guru. Jawabanmu dikumpulkan otomatis"* beserta nilainya (bila nilai tidak disembunyikan).
- Di daftar nilai & lembar jawaban ada tanda **⏱** untuk jawaban yang dikumpulkan otomatis.
- Endpoint baru: `exam-close` (guru), `exam-res` (murid); penilaian memakai satu fungsi bersama `token_finalize()` sehingga hasilnya sama persis dengan tombol Kumpulkan.

## Presensi harian, jurnal mengajar & cetak rapor lengkap (v5.30)

- **🗓️ Presensi Harian**: per kelas per tanggal, tombol H/S/I/A + keterangan, *Semua Hadir*, pindah hari. **Pindai QR** dengan kamera HP/laptop (BarcodeDetector bawaan atau `lib/jsqr` Apache-2.0) — QR di Kartu Ujian langsung bisa dipakai; bisa juga ketik NIS/nama. **Rekap bulanan** (H/S/I/A & % hadir) siap Excel/cetak.
- **📓 Jurnal Mengajar**: tanggal, jam ke-, kelas, mapel, materi/TP (saran dari daftar TP), kegiatan, catatan; murid tidak hadir terisi otomatis dari presensi. Cetak per bulan dengan tanda tangan kepala sekolah. Guru hanya bisa mengubah jurnalnya sendiri; admin melihat semua.
- **📘 Cetak Rapor**: identitas murid, nilai akhir & capaian kompetensi semua mapel (dari Rekap Nilai Rapor), ekstrakurikuler, ketidakhadiran **otomatis dari presensi semester** (bisa diganti manual), catatan wali kelas (bisa diisi otomatis dari nilai), tanggapan orang tua, tanda tangan orang tua/wali kelas/kepala sekolah. Cetak semua murid sekaligus atau satu per satu (A4).
- Data baru disinkronkan ke server sebagai dokumen `presensi`, `jurnal`, `raporx`.
- **Perbaikan Ganti Token**: token lama kini diingat (`prevCodes`, maks. 10). Murid yang **sedang mengerjakan** tetap bisa menyimpan, memuat ulang halaman, dan **mengumpulkan** jawabannya walaupun guru mengganti token; murid yang **belum mulai** ditolak dengan pesan untuk meminta token baru.

## Analisis butir, remedial otomatis, bacakan soal & dashboard sekolah (v5.29)

- **📐 Analisis Butir Soal** (Hasil Ujian → tab *Analisis Butir*): tingkat kesukaran (p), daya beda (D, kelompok atas/bawah 27%), korelasi butir–total, efektivitas tiap pengecoh, reliabilitas **Cronbach α / KR-20**, SEM, dan keputusan per soal (*Diterima / Revisi / Buang / Periksa kunci / Menunggu koreksi*). Bisa diunduh ke Excel. Kode: `public/js/analisis.js`.
- **🔁 Remedial & Pengayaan otomatis** (Hasil Ujian → tombol *Remedial & Pengayaan*): murid di bawah KKTP otomatis mendapat tugas Kelas Online berisi soal yang mereka jawab salah; murid tuntas bisa diberi tugas/materi pengayaan. Tugas hanya terlihat oleh murid sasaran (`studentIds`). Nilai terbaik remedial langsung masuk ke kolom **Remedial** daftar nilai (dibatasi KKTP sesuai pengaturan).
- **🔊 Bacakan Soal**: tombol di atas setiap soal (Ujian Token, Kelas Online, Mode Ujian) membacakan teks soal & pilihan memakai suara bahasa Indonesia bawaan perangkat — membantu siswa SD kelas rendah & berkebutuhan khusus. Tanpa server, tanpa biaya.
- **📈 Dashboard Sekolah** (khusus admin/kepala sekolah): rata-rata & ketuntasan per kelas dan per mapel, daftar nilai yang belum lengkap, uraian yang belum dikoreksi, murid perlu perhatian, dan aktivitas guru.
- Perbaikan: laporan hasil ujian kini langsung memuat jawaban yang masuk setelah guru membuka aplikasi.

## Anti-nyontek: siswa tidak bisa keluar dari halaman soal (v5.27)

Berlaku di **Ujian Token** (bawaan: aktif, kumpul otomatis setelah 3× keluar), **tugas Kelas Online** (bawaan: mati — aktifkan per tugas) dan **Mode Ujian** (sudah ada sejak v5).

- **Layar penuh** otomatis saat mulai; bila keluar dari layar penuh muncul layar *"Ujian harus di layar penuh"*.
- **Pindah aplikasi/tab, menarik notifikasi, mengunci layar** → peringatan merah besar *"Kamu keluar dari halaman ujian!"* + hitungan *Pelanggaran ke-1 dari 3*, dicatat di server.
- Batas tercapai → **jawaban dikumpulkan otomatis** (layar *"Ujian dikumpulkan otomatis"*).
- **Tombol Kembali** HP ditahan; menutup/memuat ulang halaman diminta konfirmasi (dan tidak dihitung pelanggaran); tombol *Simpan & keluar* di LMS disembunyikan.
- **Salin, tempel, potong, klik kanan, pilih teks, Ctrl+P/Ctrl+S** dinonaktifkan; memilih foto/berkas jawaban tidak dihitung pelanggaran.
- Guru mengatur di panel token (*🛡 Anti-nyontek*: Mati / Peringatan & catat saja / kumpul otomatis setelah 1, 2, 3, 5× keluar) atau di pengaturan tugas LMS. Hasil: tanda **⚠ n** (⛔ = dikumpulkan otomatis) di daftar nilai, keterangan di lembar jawaban, dan di rekap tugas LMS.
- Kode: `public/js/awas.js` (modul bersama), endpoint `exam/{token}/violation` & `siswa/item/{id}/pelanggaran`; kolom `violations` ditambahkan otomatis ke `exam_drafts` / `lms_work`.
- Catatan: browser tidak bisa mengunci HP sepenuhnya (mis. screenshot atau HP kedua); fitur ini mendeteksi, memperingatkan dan mencatat.

## Ayat Al-Qur'an otomatis — Mushaf Standar Indonesia/Kemenag (v5.25–v5.28)

- Ekstrak PDF tidak pernah bisa 100% benar untuk huruf Arab (huruf bersambung, harakat, simbol "≡"). Karena itu, bila soal menyebut **rujukan ayat** — mis. `Q.S. az-Zukhruf/43:13`, `Q.S. an-Nisā'/4:59`, `(Q.S. Al-Baqarah: 183)`, `QS. Āli 'Imrān ayat 104`, `QS. al-Ikhlas/112:1-4` — teks Arab yang rusak di dekat rujukan itu **diganti dengan teks Mushaf Al-Qur'an Standar Indonesia (Kemenag, Rasm Usmani Indonesia)**, sama seperti di buku PAI. Bila yang dikutip hanya potongan ayat, potongannya dicari dengan penjajaran urutan huruf, sehingga yang dipakai hanya bagian yang dikutip; rentang ayat diberi nomor ﴿١﴾ ﴿٢﴾ ….
- Berjalan otomatis saat unggah PDF, dan lewat tombol **🕌 Perbaiki Ayat** (semua soal, termasuk soal lama) serta tombol **🕌** per soal: cari `43:13`, `2:183-184`, atau `an-Nisa 59`, lalu *Sisipkan di soal* atau *Ganti teks Arab rusak*.
- Font ayat: **Scheherazade New** (SIL, Open Font License, `public/fonts/`) — naskhi jelas bergaya mushaf; tanda waqaf & harakat tidak lagi menumpuk ke baris lain. Baris ayat tampil sebagai blok rata kanan dengan jarak baris lega.
- **v5.28:** setiap teks Arab di dekat rujukan dibandingkan langsung dengan teks mushaf Kemenag — bila tidak sama persis (simbol rusak apa pun: ≡ ≣ □ �, huruf terpisah/terbalik, baris kosong di sela potongan, atau ejaan Utsmani lama) diganti. Soal yang **sudah tersimpan** ikut diperbaiki otomatis saat ditampilkan ke siswa (Ujian Token, Kelas Online, Kuis/Mode Ujian, pembahasan) dan saat guru membuka editor (tekan Simpan agar tersimpan permanen).
- Teks Arab tanpa rujukan ayat (hadis, doa, kosakata) tetap memakai gambar potongan PDF seperti v5.24.
- Data: `public/lib/quran/` (114 berkas, hanya surah yang dipakai yang diunduh) dari **rioastamal/quran-json** (sumber quran.kemenag.go.id), lisensi MIT — lihat `public/lib/quran/README.txt` & `LICENSE.txt`.

## Teks Arab & ayat Al-Qur'an (v5.24)

- **Teks Arab yang diketik/ditempel** (soal, pilihan, teks bacaan, materi LMS) otomatis tampil dengan font **Amiri Quran / Amiri** (SIL OFL, `public/fonts/`, hanya diunduh bila ada huruf Arab), arah kanan-ke-kiri, ukuran lebih besar — termasuk harakat & tanda mushaf Utsmani.
- **Teks Arab dari PDF** hampir selalu rusak saat diekstrak (huruf bersambung tanpa data huruf → hilang/terbalik/simbol "≡"). Pembaca PDF kini mengenali potongan teks Arab, memotongnya sebagai **gambar dari halaman PDF** (persis seperti aslinya) dan menyisipkannya di posisinya: di soal, pilihan, atau teks bacaan (`{{arab:id}}` di teks, gambar di `q.inl` / `passage.inl`). Editor menampilkan pratinjau gambar-gambar ini; hapus penandanya bila ingin mengganti dengan teks Arab ketikan.
- Berlaku di semua tampilan: editor & pratinjau, ujian token, Kuis Seru, Mode Ujian, Kelas Online, laporan.

## Kelas Online (LMS) & login siswa (v5.23)

- **Guru** (menu **🏫 Kelas Online**, mode server): pilih kelas → **Buat Kode Kelas** (tautan + QR + bagikan WhatsApp) → buat **Materi** (teks dengan tabel/pecahan, gambar, video YouTube, tautan PDF/Drive) atau **Tugas** (paket soal dari Bank Soal, semua 17 jenis soal) untuk mapel apa pun dan satu/beberapa kelas.
  - Tugas: batas waktu, durasi, jumlah kesempatan (1/2/3/tak terbatas, dipakai nilai terbaik), tampilkan nilai, pembahasan (setelah kumpul / setelah batas waktu / tidak), acak soal, tutup setelah batas waktu.
  - Draf tidak terlihat siswa. Progres: berapa siswa membuka materi / mengumpulkan tugas. Hasil per siswa (nilai terbaik, percobaan, jawaban per soal dengan kunci), ekspor Excel, izinkan mengerjakan ulang.
- **Siswa** (`belajar.html`, juga dari halaman utama "🎒 Masuk Siswa"): masuk dengan **kode kelas → pilih nama → NIS** (NISN juga diterima). Beranda bergaya Quizizz: tugas yang menunggu, filter mapel, tab Tugas/Materi, kerjakan dengan simpan otomatis & lanjut nanti, nilai + konfeti, pembahasan bila dibuka guru.
- **Keamanan**: token siswa terpisah dari akun guru (ditolak di semua API guru); siswa hanya menerima soal **tanpa kunci** (kunci hanya di pembahasan yang dibuka guru); NIS tidak dikirim ke daftar nama; gambar materi hanya bisa diambil bila memang ada di materi kelasnya. "Ganti kode" membuat semua siswa kelas itu keluar.
- Data baru: dokumen `lmsItems` (disinkronkan seperti paket soal, hanya pembuat/admin yang bisa mengubah) dan tabel `lms_sessions`, `lms_work`, `lms_views` (dibuat otomatis).

## Langganan: QRIS statis & masa coba 3 hari (v5.22)

- **Panel Pemilik** (`app.html#/pemilik`) hanya untuk akun pemilik platform (`is_super`). Admin sekolah yang mendaftar tidak melihat menu ini dan API `owner/*` menolak dengan "Hanya pemilik platform."
- **QRIS statis**: Panel Pemilik → ⚙️ Harga & Rekening → unggah gambar QRIS dan pilih metode (QRIS saja / QRIS & transfer / transfer saja). Sekolah melihat QRIS + nominal tepat (harga + kode unik), tombol Simpan QRIS & Salin nominal, lalu mengunggah bukti bayar untuk disetujui di tab Pembayaran.
- **Masa coba gratis 3 hari** (bawaan; bisa diubah di Panel Pemilik). Setelah habis, sekolah otomatis diarahkan ke menu Langganan (juga dicek tiap 5 menit saat aplikasi terbuka); data tetap aman.

## Kartu Panitia Ujian (v5.20)

- Menu **🎫 Kartu Panitia**: kartu tanda pengenal panitia ujian dengan foto, nama, jabatan, dan NIP.
- **13 desain** untuk berbagai acara: Retro Pop, Elegan Navy, Ceria Gradasi, Resmi Sekolah, Minimalis, Neon Malam (lomba/pentas seni), Sporty (olahraga/class meeting), Batik Nusantara (acara budaya/HUT sekolah), Wisuda Emas (wisuda/perpisahan), Hijau Islami (PHBI/pesantren kilat), Pastel Ceria (MPLS/acara anak), Teknologi (seminar/olimpiade), Merah Putih (HUT RI/upacara) — warna utama, ukuran teks, dan ukuran foto bisa diatur.
- **Ukuran**: semua ukuran plastik ID card — tegak B1 (5,5 × 8,5), B2 (6,5 × 10,5), B3 (8 × 10,5), B4 (9 × 13 cm) dan mendatar A1 (9 × 5,5), A2 (9,5 × 6,5), A3 (10 × 8 cm), mengikuti ukuran dalam plastik — serta kartu PVC 5,4 × 8,6 cm, name tag, A6, atau ukuran sendiri (mm). Pratinjau tersusun rapi dalam beberapa kolom.
- **Teks bisa diganti**: nama sekolah, judul besar (`|` = baris baru), nama kegiatan, sapaan, teks bawah. Logo sekolah dipakai bersama Kartu Ujian & Absensi.
- **Anggota**: tambah manual, ambil dari akun guru, atau tempel daftar `Nama | Jabatan | NIP` (bisa dari Excel). **Unggah banyak foto sekaligus**: dicocokkan otomatis ke anggota dari nama file (nama atau NIP), sisanya dipilih manual; foto dipotong otomatis.
- **Cetak langsung** (lembar A4 dengan garis potong) dan **unduh JPG** (per kartu atau per lembar A4) serta **PDF** (lembar A4 atau satu kartu per halaman). Font ikut tertanam sehingga hasil sama dengan pratinjau. Tanpa pustaka luar (`public/js/panitia.js`).

## Absensi Ujian (v5.19)

- Menu **📋 Absensi Ujian**: daftar hadir peserta per kelas, siap cetak A4 (20 murid per halaman; tiap kelas mulai di halaman baru).
- **Kop sekolah**: logo kiri (dan logo kanan opsional), baris instansi, nama sekolah, alamat, garis ganda. **Nama mata pelajaran** tampil di bawah kop, diikuti kelas, hari/tanggal, ruang, dan waktu.
- Tabel: No, NIS, NISN, Nama, kolom tanda tangan zig-zag, keterangan. Di bawah: rekap jumlah hadir, tanda tangan **Pengawas** dan **Kepala Sekolah** (nama + NIP).
- **Kehadiran otomatis** (mode server): pilih ujian (token asesmen atau Kuis/Mode Ujian berkelas), kolom Ket. terisi Hadir/Tidak hadir dari data ujian.
- Logo, Kepala Sekolah, NIP, dan kota dipakai bersama dengan Kartu Ujian (cukup diisi sekali).

## Kuis Seru: power-up, soal penebusan, mode tim (v5.18)

Terinspirasi sistem permainan kuis populer, dengan nama dan tampilan milik sendiri:
- **🎁 Power-up**: murid mendapat 1 power-up setiap 3 jawaban benar beruntun (maks. 3 disimpan): **✖️2 Poin Ganda**, **✂️ 50:50** (hapus 2 pilihan salah), **🛡️ Perisai Beruntun** (beruntun tidak putus saat salah), **⏳ +10 Detik**. Dihitung di server.
- **🔁 Soal penebusan**: setelah soal terakhir, 2 soal yang salah (3 bila ≥15 soal) muncul lagi. Benar → soal dihitung benar + setengah poin.
- **👥 Mode tim**: 2–6 tim, murid dibagi otomatis seimbang. Juara tim = rata-rata poin anggota. Klasemen tim tampil di layar guru dan HP murid.
- Reaksi emoji beranimasi setelah menjawab; murid yang sedang menjawab langsung melihat juara saat guru mengakhiri kuis.
- Semua bisa dinyalakan/dimatikan saat membuat kuis (mode Permainan).

## Kunci jawaban otomatis dari PDF (v5.17)

- Tulis bagian **KUNCI JAWABAN** (atau *Pedoman Penskoran dan Kunci Jawaban*) di bawah soal pada PDF. Saat diunggah, kunci **semua jenis soal** otomatis terpasang dan tercentang: pilihan ganda, pilihan ganda kompleks, benar/salah, menjodohkan, isian, dan uraian (jawaban acuan).
- Format yang dikenali: per nomor (`1. B  2. C`), tabel mendatar (`No 1 2 3` / `Kunci B C A`), tabel `No | Kunci` dua kolom, nomor dan jawaban di baris terpisah, PG kompleks `A, C` / `A dan C` / `AC`, B/S `Benar`/`Salah`/`B`/`S`.
- Editor menampilkan **✅ Kunci** di tiap soal; ringkasan "⚠️ N soal belum ada kunci → lihat" langsung melompat ke soal yang perlu dilengkapi.

## Kartu Ujian & Foto Murid (v5.16)

- Menu **🪪 Kartu Ujian**: pilih kelas (boleh beberapa), lalu cetak kartu peserta berisi **nama, kelas, NIS, NISN, foto 3×4, nomor peserta, ruang/sesi**, kode QR masuk ujian (membuka `/gabung` dengan nama terisi), serta tanda tangan kepala sekolah. Logo sekolah bisa dipasang. 8 kartu per lembar A4; untuk PDF pilih "Simpan sebagai PDF" saat mencetak.
- Data diambil dari murid yang sudah terdaftar. Tabel kelas kini punya kolom **Foto** dan **NISN** terpisah; impor Excel otomatis menyimpan NISN (dan melengkapi NISN murid yang sudah ada).
- **Pasang foto otomatis**: unggah banyak foto sekaligus, dicocokkan otomatis dari nama file (NISN, NIS, atau nama murid, mis. `0098765432.jpg` / `Eka Saputra.jpg`). Foto yang tidak cocok bisa dipilihkan manual. Foto dipotong 3×4 dan diperkecil (±30 KB) lalu disimpan di server; bisa juga dipasang/diganti satu per satu dengan klik kotak foto.

## Satu pintu masuk murid: /gabung (v5.15)

- Murid cukup membuka **`domain/asesmen/gabung`**, menulis **nama**, lalu **kode atau token** — berlaku untuk semua jenis ujian: kode Kuis Seru (6 angka, permainan maupun Mode Ujian) dan token ujian asesmen (6 huruf/angka). Aplikasi mengenali jenisnya sendiri dan mengarahkan ke ujian yang tepat.
- Nama yang diketik dipakai otomatis: dipilihkan dari daftar kelas bila cocok (lalu tinggal isi NIS), atau menjadi nama panggilan di kuis bebas.
- Link lama tetap berfungsi (`kuis.html?kode=…`, `ujian.html?token=…`), dan saling dialihkan bila kode/token tertukar. `domain/asesmen/gabung/KODE` langsung terisi kodenya.

## Perpustakaan Soal & Hasil Ujian (v5.14)

- **📚 Perpustakaan Soal** (menu Soal): kartu bersampul (gambar soal atau ikon mapel), jumlah soal & jenis soal, pembuat, berapa kali dipakai. Panel kiri: Semua / Milik saya / Guru lain / **Folder**. Pencarian, urutan (terbaru, A–Z, paling sering dipakai, soal terbanyak), tampilan kartu/daftar. Tombol **▶ Mulai** → Kuis Permainan, Ujian (Kuis Mode Ujian), atau Asesmen + Token; menu **⋯** → detail, edit, duplikat, pindah folder, lihat hasil, hapus. Halaman detail paket soal: daftar soal (kunci bisa disembunyikan) dan riwayat pemakaian.
- **📊 Hasil Ujian** (menu Kuis): semua laporan ujian token/asesmen, Kuis Mode Ujian, dan Kuis Permainan dengan filter jenis, kelas, mapel, waktu, milik saya, dan per paket soal. Laporan tiap ujian: ringkasan (mengumpulkan, rata-rata, tertinggi/terendah, % tuntas KKTP), peringatan soal sulit, tab **Peserta** (peringkat 🥇, ✔/✖/○, **peta jawaban per soal**, waktu, buka jawaban/koreksi), tab **Analisis Soal** (% benar, Mudah/Sedang/Sulit, sebaran pilihan A–E dengan kunci ditandai), tab **Belum mengerjakan**; unduh Excel, cetak, simpan nilai kuis. Ujian token untuk beberapa kelas digabung dalam satu laporan.
- Menu **Unggah & Buat Soal** untuk mengunggah PDF/teks dan membuat soal; **Ujian Berjalan** untuk memantau ujian yang sedang berlangsung.

## Atasi murid bermasalah, simpan otomatis ujian token, perpustakaan soal (v5.13)

- Tombol **🛠 Atasi masalah** per murid (Kuis Mode Ujian: tabel peserta; ujian token: kolom Online di daftar nilai). Hanya murid itu yang terpengaruh:
  - **▶ Lanjutkan** — jawaban tetap tersimpan (HP mati, terkunci karena pelanggaran, tak sengaja Selesai, waktu habis). Kuis Mode Ujian: bisa **tambah waktu** & hapus catatan pelanggaran; layar murid otomatis kembali ke ujian. Ujian token: waktu dimulai lagi saat murid menekan Mulai.
  - **↻ Ulang dari awal** — jawaban & nilai murid itu dihapus.
  - **🚫 Keluarkan** (Kuis) — bila murid salah memilih nama.
- **Ujian token kini menyimpan jawaban ke server** setiap beberapa detik (tabel `exam_drafts`, dibuat otomatis): bila HP mati, murid membuka token yang sama di HP lain dan **melanjutkan** jawaban & waktunya. Menu Ujian Berjalan menampilkan jumlah yang sedang mengerjakan ujian token.
- **Bank Soal (Perpustakaan Soal)**: pencarian (judul, isi soal, teks bacaan, nama guru) dan filter jenis soal.
- **Hasil ujian**: menu **📡 Ujian Berjalan & Hasil** (bagian Riwayat → 📊 Hasil/Nilai), selain halaman tiap asesmen & layar Kuis.

## Ujian berjalan, riwayat & ujian untuk beberapa kelas (v5.12)

- Menu **📡 Ujian Berjalan & Riwayat** (versi server): semua Kuis Seru, Mode Ujian, dan ujian token yang sedang berlangsung di sekolah — jumlah yang bergabung, sedang mengerjakan, selesai, pelanggaran, rata-rata — diperbarui otomatis tiap 8 detik; tombol buka pengawas, **Akhiri**/**Tutup Ujian**; penanda "⚠ lebih dari sehari" untuk yang lupa diakhiri; tabel **riwayat** dengan rata-rata nilai; filter "Milik saya".
- **Kuis Seru / Mode Ujian untuk beberapa kelas**: pilih "🏫 Beberapa kelas sekaligus…", centang kelasnya. Murid memilih kelas lalu namanya (+NIS). "Simpan sebagai Nilai" membuat satu asesmen untuk tiap kelas.
- **Satu token untuk beberapa kelas**: di panel token asesmen, tombol **＋ Kelas lain (token sama)**. Asesmen dibuat otomatis untuk tiap kelas; murid memilih kelas & nama; jawaban masuk ke daftar nilai kelasnya. Buka/tutup/ganti token berlaku untuk semua kelas itu.
- Essay dengan bagian a, b, c (mis. "Hitunglah: a… b… c…") tetap dibaca **Uraian**, bukan pilihan ganda; tabel berkolom sempit dikenali dari kolom yang sejajar (v5.11.2).

## Tabel & halaman petunjuk sebelum ujian (v5.11)

- **Tabel** dari PDF/Word (bergaris maupun tidak) dan dari Excel (tempel, dipisah Tab) dikenali otomatis dan tampil sebagai tabel rapi di soal & teks bacaan. Bisa juga diketik: `| Kelas | Jumlah |` per baris (tombol ▦ di editor). Garis tabel tidak lagi disangka garis pecahan.
- **Petunjuk soal**: bagian `PETUNJUK UMUM` / `Petunjuk Pengerjaan` di PDF (sebelum soal pertama) diambil otomatis; bisa diubah di editor paket soal (kosong = petunjuk standar). Murid membaca petunjuk + cara menjawab tiap jenis soal **setelah memasukkan NIS**, wajib mencentang "Saya sudah membaca petunjuk", lalu menekan Mulai — **waktu ujian baru berjalan setelah Mulai**. Di Kuis Seru, petunjuk juga tampil di ruang tunggu.

## Teks bacaan untuk beberapa soal (v5.10)

Tulis baris petunjuk seperti `Bacalah teks berikut untuk menjawab soal nomor 6–10!` sebelum teksnya (judul opsional di baris berikutnya), lalu lanjutkan dengan soal nomor 6. Teks otomatis dipasangkan ke soal 6–10, tampil di atas setiap soal itu (bisa disembunyikan murid), dan saat soal diacak kelompoknya tetap berdekatan. Bentuk lain yang dikenali: `… soal no. 6 s.d. 10`, `… nomor 6, 7, dan 8`, `Teks berikut untuk menjawab soal 11-13`. Tanpa nomor (`Bacalah teks berikut!`) → hanya untuk 1 soal sesudahnya. Gaya AKM `PILIHAN GANDA / NOMOR 1–5` + kasus → teks bacaan hanya untuk nomor itu; petunjuk umum di awal dokumen masuk ke halaman Petunjuk (v5.11.1). Gambar & tabel di dalam teks ikut tersusun (teks → gambar → tabel, atau atur dengan `{{gambar}}`). Di editor: tombol 📖 pada soal. Aturan lengkap: menu **Panduan Jenis Soal → Teks bacaan**.

## Pecahan, label ganda, klik halus & efek menu (v5.9)

- **Pecahan bersusun dari PDF** (pembilang di atas garis, penyebut di bawah) kini terbaca utuh menjadi `15/16`; garis bagi dideteksi dari gambar vektor PDF sehingga tabel angka tidak ikut tergabung. Di web, pecahan `a/b` ditampilkan bersusun (tanggal `12/03/2024` dan satuan `km/jam` tidak diubah).
- **Huruf pilihan ganda dobel** seperti `a) A. …` dibuang sehingga hanya huruf dari web yang tampil; baris berisi label saja (`a) A.   b) B.`) dipasangkan dengan isi di baris bawahnya.
- **Klik lebih halus**: umpan balik tekan langsung di HP (tanpa jeda ketuk), transisi tombol/pilihan, dan halaman masuk dengan animasi lembut.
- **Efek membuka menu**: ikon menu + maskot muncul ±0,7 detik disertai bunyi pendek (nada berbeda tiap menu). Tidak menghalangi klik; bisa dimatikan/diatur volumenya di **Pengaturan → ✨ Efek Menu**, dan otomatis lebih tenang bila perangkat memilih "kurangi gerakan".

## Hak akses antar-guru dalam satu sekolah (v5.8)

| Data | Guru lain di sekolah yang sama | Pembuat | Admin sekolah |
|---|---|---|---|
| Kelas, murid, mapel, TP | lihat & ubah (hapus: hanya admin) | – | semua |
| Asesmen & nilainya | **hanya lihat** (rapor & leger tetap lengkap) | ubah & hapus | ubah & hapus |
| Paket soal | lihat, pakai, duplikat | ubah & hapus | ubah & hapus |
| Kuis Seru / Mode Ujian | lihat hasil | mulai, akhiri, koreksi, hapus | semua |

Aturan dijaga di **server** (bukan hanya tombol yang disembunyikan). Asesmen lama yang dibuat sebelum v5.8 dianggap milik guru yang terakhir menyimpannya. Data antar-sekolah tetap terpisah total.

## Impor murid dari Excel, format apa pun (v5.7)

Menu **Kelas, Murid & Mapel** → **📥 Unggah Excel** (ke kelas yang dibuka) atau **📥 Impor Kelas & Murid dari Excel** (sekaligus membuat kelas). File juga bisa diseret ke halaman. **📋 Tempel Daftar** memakai pendeteksi yang sama.

- File: `.xlsx`, `.xls` (Excel lama), `.xlsm`, `.ods`, `.csv`, `.txt`.
- Otomatis mengenali: kop/judul di atas tabel, baris judul kolom di baris mana pun (termasuk judul 2 baris & sel gabungan), urutan kolom bebas, ekspor **Dapodik** (Nama, NIPD, NISN, JK, Rombel), judul kolom yang berulang, baris tanda tangan/"Mengetahui"/jumlah di bawah, kolom nama ayah/ibu/wali (tidak tertukar), NIS yang tersimpan sebagai angka (termasuk `1,23E+09`) dan nol di depan NISN. Tanpa judul kolom pun, kolom nama & NIS ditebak dari isinya.
- Murid bisa dimasukkan ke kelas yang dibuka, **dibagi per kolom Kelas/Rombel** (kelas yang belum ada dibuat otomatis, lengkap dengan fasenya), atau **satu kelas per sheet**.
- Pratinjau sebelum impor; kolom bisa diganti manual bila ada yang tertukar; NAMA KAPITAL bisa dirapikan; murid yang sudah ada dilewati (dan NIS yang masih kosong dilengkapi).
- Pembaca Excel: SheetJS Community 0.18.5 (Apache-2.0, `public/lib/xlsx/`), hanya dimuat saat mengunggah dan diproses di browser — file tidak dikirim ke server.

## Lupa password lewat email (v5.6, versi PHP)

- Di halaman masuk ada tautan **🔑 Lupa password?**. Pengguna menulis email/username, lalu menerima email berisi tombol **Buat Password Baru**. Tautannya berlaku **60 menit** dan hanya bisa dipakai **sekali**.
- Setelah password diganti, **email konfirmasi** dikirim dan semua perangkat lain otomatis dikeluarkan. Email konfirmasi juga dikirim bila password diganti dari menu Akun Guru.
- Email tujuan: kolom **Email** akun (diatur di **Akun Guru**, atau oleh admin sekolah lewat tombol ✉️ di daftar guru); bila kosong dan username berupa email, username yang dipakai. Akun tanpa email diminta menghubungi admin sekolah.
- Pengirim email diatur di **Panel Pemilik → Harga & Rekening → Pengiriman Email**. Tanpa SMTP, aplikasi memakai `mail()` bawaan hosting (sering masuk Spam). Disarankan: buat akun email `no-reply@domain-anda` di cPanel → Email Accounts, lalu isi host/port/username/password SMTP-nya, dan tekan **Kirim Email Uji**. Password SMTP disimpan di database dan tidak pernah dikirim ke browser.
- Keamanan: token acak 256-bit disimpan dalam bentuk hash, pembatasan permintaan per IP & per akun, dan pesan yang sama untuk akun yang tidak terdaftar.

## Soal bergambar
- Saat PDF diunggah, **gambar di dalam soal ikut diambil otomatis**. Gambar dipotong langsung dari halaman PDF dalam resolusi tinggi sehingga utuh dan tajam, lalu ditempel ke soal tempat gambar itu berada. Kop/logo sekolah di atas soal pertama dilewati.
- Soal yang **pilihan jawabannya berupa gambar** (baris hanya berisi `A. B. C. D.`) dikenali sebagai pilihan ganda, dan gambar pilihannya diambil sekaligus.
- Gambar yang tidak terambil otomatis (mis. grafik atau tabel yang digambar dengan garis) bisa dipotong manual dengan **✂️ Dari PDF**: seret di atas halaman PDF. Untuk paket soal yang sudah tersimpan, buka PDF-nya lewat **📄 Buka PDF (ambil gambar)** di editor.
- Murid bisa **mengetuk gambar untuk memperbesar** di halaman ujian dan Kuis Seru.
- Contoh: `contoh-soal/contoh-soal-bergambar.pdf`.

## Hak edit soal (versi server)
- Setiap paket soal mencatat **pembuatnya**.
- **Guru** hanya bisa mengedit atau menghapus paket soal miliknya. Paket soal guru lain bisa dilihat, dipakai untuk asesmen/kuis, atau **diduplikat** menjadi salinan milik sendiri.
- **Admin sekolah** bisa mengedit dan menghapus semua paket soal di sekolahnya.
- Aturan ini dijaga di server: perubahan yang tidak berhak ditolak.

## Mode SaaS (versi PHP): banyak sekolah berlangganan

Versi PHP berjalan sebagai layanan berlangganan:
- **Halaman utama** (`index.html`) berisi fitur, harga (diambil dari server), FAQ, serta tombol *Coba Gratis* dan *Masuk*. Aplikasi guru ada di `app.html`.
- **Akun pertama** yang dibuat saat pemasangan adalah **pemilik platform**. Sekolahnya sendiri tanpa batas waktu, dan menu **👑 Panel Pemilik** tersedia untuk:
  - melihat semua sekolah (kontak, jumlah guru/murid/asesmen, status, pendapatan),
  - memperpanjang, mengatur tanggal berakhir, menonaktifkan sekolah, atau mengatur ulang password admin sekolah,
  - memverifikasi **bukti transfer** (Setujui/Tolak). Masa aktif sekolah bertambah otomatis saat pembayaran disetujui,
  - mengatur **harga paket**, lama masa coba, info rekening, WhatsApp, dan email.
- **Sekolah lain mendaftar sendiri** lewat *Daftar Sekolah* dan langsung mendapat masa coba gratis (bawaan 14 hari). Data setiap sekolah terpisah.
- Menu **💳 Langganan** di akun sekolah: pilih paket, transfer sesuai nominal (harga + kode unik), lalu unggah foto bukti transfer.
- Kalau masa aktif habis, aplikasi sekolah terkunci (data tetap aman) dan token ujian sekolah itu tidak bisa dipakai sampai diperpanjang.
- Memperbarui dari versi PHP 3.x tidak menghapus data. Data lama otomatis menjadi milik sekolah pemilik platform.

## Kuis Seru (kuis live bergaya permainan, versi PHP)

Menu **🎮 Kuis Seru (Live)** di aplikasi guru:
1. Guru memilih paket soal (pilihan ganda, benar/salah, isian), waktu per soal, dan kelas. Kelas boleh dikosongkan, maka murid cukup mengetik nama panggilan.
2. Layar guru (bisa layar penuh untuk proyektor) menampilkan **kode 6 angka** serta tombol Salin Link/WhatsApp. Murid membuka `kuis.html`, memasukkan kode, lalu memilih avatar dan nama (+ NIS bila diisi).
3. Guru menekan **Mulai**. Setiap murid menjawab dengan timer per soal dan langsung tahu benar/salah:
   - poin = 500 + bonus kecepatan (maks. 500) + bonus beruntun (100/soal, maks. 500),
   - semua poin dihitung di server.
4. Layar guru menampilkan **papan peringkat langsung** dan progres tiap murid. Setelah **Akhiri**, tampil **podium juara**, hasil per murid, dan ketercapaian per soal.
5. **Simpan sebagai Nilai** membuat asesmen baru (mis. Formatif) dengan nilai = benar ÷ jumlah soal × 100.

### Mode Ujian
Saat membuat Kuis Seru, pilih **📝 Ujian** (bukan 🎮 Permainan):
- **Timer total** (15–120 menit, atau tanpa batas), dihitung sejak murid menekan *Mulai Ujian*.
- Murid bebas pindah soal, mengganti jawaban, dan menandai **ragu-ragu**. Peta nomor soal diberi warna (dijawab / ragu / belum).
- Soal **uraian ikut dipakai**. Guru mengoreksinya lewat tombol **📝 Koreksi**, dengan saran skor dari kata kunci.
- Jawaban **tersimpan otomatis** ke server, dengan cadangan di HP. Murid bisa melanjutkan setelah refresh atau HP mati.
- **Pengawasan**: keluar dari halaman ujian (pindah aplikasi/tab) tercatat sebagai pelanggaran. Bisa diatur supaya ujian **dikumpulkan otomatis** setelah 1/3/5 pelanggaran. Memuat ulang halaman tidak dihitung.
- **Layar pemantauan guru**: status, progres, jumlah ragu, pelanggaran, sisa waktu, dan nilai tiap peserta, diperbarui setiap 2 detik. Tombol ↻ mengulang ujian satu peserta.
- **Akhiri Ujian** mengumpulkan otomatis lembar jawaban yang belum dikirim. Setelah itu tampil hasil, rata-rata, ketercapaian KKTP, dan ketercapaian per soal.
- **Simpan sebagai Nilai** memakai nilai ujian (poin diperoleh ÷ total poin × 100, termasuk hasil koreksi uraian).

## Pasang di hosting biasa (PHP + MySQL) — paling mudah, tanpa Node.js

Cara ini cocok untuk hosting cPanel pada umumnya. Tidak perlu Setup Node.js App dan tidak mengganggu situs lain di `public_html`. Butuh PHP 7.2+ (dengan PDO MySQL) dan MySQL/MariaDB.

1. **cPanel → MySQL® Databases**: buat database dan user, lalu tambahkan user ke database dengan **ALL PRIVILEGES**. Catat nama lengkapnya (biasanya diawali nama akun, mis. `akunanda_asesmen`).
2. **File Manager → `public_html`**: unggah `asesmen-merdeka-php.zip`, lalu **Extract**. Akan terbentuk folder `public_html/asesmen`.
3. Buka `https://domainanda.com/asesmen/app.html`. Isi formulir **pengaturan database**, lalu buat **akun pemilik**. Halaman utama untuk calon pelanggan ada di `https://domainanda.com/asesmen/`.

Catatan:
- Pengaturan database disimpan di `asesmen/api/config.php`, dan file ini tidak bisa dibuka dari browser. Untuk mengisi ulang, hapus file itu lalu buka aplikasinya lagi.
- Folder bisa diberi nama lain, atau isinya diletakkan langsung di `public_html` kalau ingin dipakai di domain utama.
- Untuk memperbarui aplikasi, extract versi baru ke folder yang sama dan timpa file lama. Data tetap aman di database.

## Pasang di hosting (cPanel dengan Node.js & MySQL)

**Kebutuhan:** Node.js 14 atau lebih baru (disarankan 18+) dan MySQL 5.7+ atau MariaDB 10.3+.

### 1. Buat database
Di cPanel buka **MySQL® Databases**:
1. Buat database, misalnya `namaakun_asesmen`.
2. Buat user database beserta password-nya.
3. Tambahkan user tersebut ke database dengan hak **ALL PRIVILEGES**.

Tabel akan dibuat otomatis saat aplikasi pertama kali jalan. Kalau gagal, impor `schema.sql` lewat **phpMyAdmin**.

### 2. Unggah file aplikasi
Unggah seluruh isi repositori **kecuali** `node_modules/` ke folder di luar `public_html`, misalnya `/home/namaakun/asesmen`. Bisa lewat File Manager (unggah zip lalu *Extract*) atau `git clone` dari Terminal.

### 3. Buat file `.env`
Salin `.env.example` menjadi `.env` di folder yang sama, lalu isi:
```
DB_HOST=localhost
DB_USER=namaakun_userdb
DB_PASSWORD=password_database
DB_NAME=namaakun_asesmen
```

### 4. Setup Node.js App
Di cPanel buka **Setup Node.js App** → **Create Application**:

| Isian | Nilai |
|---|---|
| Node.js version | versi terbaru yang tersedia (≥ 18 disarankan) |
| Application mode | Production |
| Application root | `asesmen` (folder dari langkah 2) |
| Application URL | domain atau subdomain, misalnya `asesmen.sekolahanda.sch.id` |
| Application startup file | `server.js` |

Klik **Create**, lalu **Run NPM Install**, kemudian **Restart**.

> Sebaiknya pakai **subdomain sendiri** (misalnya `asesmen.domain.sch.id`), bukan sub-folder, supaya alamat `/api` tidak bentrok.

### 5. Mulai pakai
1. Buka alamat aplikasi. Muncul layar **Pemasangan pertama** untuk membuat akun admin (nama sekolah, nama Anda, username, password).
2. Isi data kelas/murid/mapel, atau klik **Muat Data Contoh** untuk mencoba.
3. Kalau sebelumnya memakai versi lokal, buka *Pengaturan → Data*. Ekspor cadangan dari browser lama, lalu **Pulihkan dari Cadangan** di versi server.
4. Untuk ujian: buat asesmen yang terhubung ke paket soal, tekan **▶ Buka Ujian**, lalu bagikan token atau tautannya ke murid.

### Di VPS (tanpa cPanel)
Jalankan perintah-perintah ini:
```bash
git clone <repo> asesmen
```
```bash
cd asesmen
```
```bash
npm install --omit=dev
```
```bash
cp .env.example .env
```
Isi `.env` dengan data database, lalu jalankan aplikasi dengan pm2:
```bash
npx pm2 start server.js --name asesmen
```
Setelah itu pasang reverse proxy Nginx ke `http://127.0.0.1:3000` dan aktifkan HTTPS (misalnya dengan certbot).

## Menjalankan di komputer sendiri
Perintahnya:
```bash
npm install
```
```bash
cp .env.example .env
```
Isi `.env`, lalu:
```bash
npm start
```
Buka `http://localhost:3000`.

Tanpa database, folder `public/` juga bisa dibuka sebagai situs statis (mode lokal):
```bash
cd public && python3 -m http.server 8000
```

## Struktur

```
public/api/index.php API versi PHP (hosting biasa, tanpa Node.js)
server.js            server Express (API + file statis dari public/)
server/db.js         koneksi MySQL & pembuatan tabel otomatis
server/api.js        login, akun guru, sinkronisasi data, ujian murid
schema.sql           struktur tabel (opsional, untuk phpMyAdmin)
.env.example         contoh konfigurasi database
public/index.html    halaman utama (landing page)
public/app.html      aplikasi guru
public/ujian.html    halaman ujian murid (token)
public/kuis.html     halaman pemain Kuis Seru
public/css/style.css tema 3D & warna dinamis
public/js/calc.js    jenis asesmen, istilah, rumus nilai rapor, predikat, deskripsi
public/js/parser.js  konversi teks/PDF → soal, penilaian jawaban (dipakai juga oleh server)
public/js/store.js   penyimpanan data (lokal atau server) & data contoh
public/js/app.js     semua tampilan/menu guru
public/js/student.js halaman ujian murid
public/js/art.js     ilustrasi SVG orisinal (maskot Kubi, objek 3D)
public/fonts/        font Unbounded & Plus Jakarta Sans (OFL)
public/lib/pdfjs/    pdf.js (Apache-2.0) untuk membaca PDF
public/lib/xlsx/     SheetJS 0.18.5 (Apache-2.0) untuk membaca Excel/ODS/CSV
public/contoh-soal/  contoh file PDF soal untuk dicoba
tests/run-tests.js   pengujian parser & penghitungan (npm test)
```

## Keamanan
- Password guru disimpan dalam bentuk hash (scrypt), dan login dibatasi setelah banyak percobaan gagal.
- File `.env`, `server/`, dan `node_modules/` tidak bisa diakses dari browser. Hanya isi folder `public/` yang disajikan.
- Kunci jawaban tidak pernah dikirim ke perangkat murid.
- Isi **NIS** untuk setiap murid supaya murid tidak bisa masuk dengan nama temannya.
- Pakai HTTPS (di cPanel biasanya otomatis lewat AutoSSL).
