# Fase 3: Desain UI/UX — Dayform

Dokumen ini merupakan rancangan UI/UX resmi untuk **Dayform** (Habit Tracker Web App) pada **Fase 3 SDLC**, yang disusun dengan mengintegrasikan secara langsung materi kuliah **Interaksi Manusia dan Komputer (IMK / ISA 203)**:
1. **Pengantar Desain Interaksi (Week-01):** *6 Usability Goals* & *User Experience (UX) Goals*.
2. **Prinsip Dasar Desain Interaksi (Week-02):** *Visibility, Feedback, Constraint, Consistency, Affordance*.
3. **Prinsip Gestalt pada UI (Week-02 / Week-7):** *Similarity, Proximity, Enclosure, Continuation, Figure & Ground*.
4. **Emotional & Expressive Interfaces + Shneiderman's 8 Golden Rules (Week-02 / Week-5):** *Visceral, Behavioral, Reflective*, *Persuasive Technology*, *Micro-interactions*, & *8 Golden Rules*.
5. **Design Thinking, Ideation (HMW, Impact-Effort), & Low-Fidelity Prototype (Week-02 / Pertemuan 9):** Alur perancangan berbasis kebutuhan nyata mahasiswa/anak muda.
6. **Evaluasi & Pengumpulan Data (Week-02 / Pertemuan 6):** Rencana uji kegunaan (*Think Aloud / Usability Testing*) dan metrik **UEQ** (*User Experience Questionnaire*).

---

## 1. Landasan Design Thinking & Ideation (IMK)

### 1.1 Point of View (POV) & How Might We (HMW)
- **Persona Utama:** Mahasiswa / anak muda usia produktif yang ingin membangun kebiasaan positif (belajar, olahraga, tidur teratur, membaca) menggunakan HP maupun laptop, sering mudah lupa atau kehilangan motivasi ketika *streak* terputus.
- **POV Statement:** Pengguna membutuhkan cara mencatat kebiasaan harian yang cepat (< 3 detik per check-in), tidak membuat kewalahan, tetap fleksibel jika lupa check-in kemarin, dan memberi rasa puas (*rewarding*) tanpa membuat rasa bersalah (*feel guilty*).
- **How Might We (HMW):**
  - *HMW* membuat pengguna bisa check-in kebiasaan hari ini hanya dengan **1 kali ketuk** begitu membuka aplikasi?
  - *HMW* menjaga motivasi ketika pengguna sempat terlewat beberapa hari (*backfill* hingga 7 hari ke belakang, tanpa pesan menghakimi)?
  - *HMW* menyajikan daftar kebiasaan, progres mingguan, dan *streak* secara bersih tanpa beban memori jangka pendek?

### 1.2 Prioritas Fitur MVP (Impact-Effort Matrix)
- **Do It Now (High Impact, Low-Medium Effort):**
  - Halaman `/today` sebagai *landing page* setelah login (langsung fokus ke kebiasaan hari ini).
  - 1-klik check-in + *optimistic UI feedback* + tombol *Undo* singkat (toast).
  - Backfill 7 hari terakhir langsung dari detail/ringkasan kebiasaan (tanggal masa depan dinonaktifkan/*constraint*).
  - CRUD Kebiasaan + Arsip (bukan langsung hapus permanen agar aman/*safety*).
  - Pengaturan Profil, Zona Waktu (*Timezone*), & Bahasa (ID default, struktur siap i18n).

---

## 2. Peta Navigasi & Arsitektur Informasi

```text
[Pengunjung / Belum Login]
 ├── /login      (Masuk ke akun)
 └── /register   (Daftar akun baru)
        │
        ▼ (Auth sukses -> Redirect ke /today)
[Pengguna Terautentikasi]
 ├── /today          [Tab Utama 1: Hari Ini]
 │     ├── Ringkasan progres harian (X/Y selesai)
 │     ├── Daftar kebiasaan jatuh tempo hari ini (1-klik Check-in)
 │     └── Quick action: "+ Tambah Kebiasaan"
 ├── /habits         [Tab Utama 2: Kebiasaan]
 │     ├── Daftar semua kebiasaan aktif & filter/tab "Diarsipkan"
 │     ├── Aksi cepat: Edit, Arsipkan/Pulihkan, Hapus (konfirmasi)
 │     └── /habits/:id  [Detail & Riwayat Kebiasaan]
 │           ├── Statistik: Current Streak, Best Streak, Ringkasan 7 Hari
 │           └── Grid 7 hari terakhir (klik untuk backfill check-in)
 └── /settings       [Tab Utama 3: Pengaturan]
       ├── Profil (Nama, Email)
       ├── Zona Waktu (Timezone lokal untuk perhitungan hari & streak)
       ├── Preferensi Bahasa (Indonesia / siap multi-bahasa)
       └── Tombol Keluar (Logout)
```

### Struktur Navigasi Responsif
- **Mobile (~360px - 767px):** *Bottom Navigation Bar* tetap di bawah dengan **3 menu utama** (`Hari Ini`, `Kebiasaan`, `Pengaturan`) agar mudah dijangkau ibu jari (*thumb zone*) + tombol aksi utama `+` yang jelas.
- **Desktop (>= 768px / 1024px+):** *Left Sidebar* ramping (lebar ~240px) dengan navigasi yang sama + konten utama terpusat (*max-width: 960px*) agar nyaman dibaca dan tidak melebar berlebihan.

---

## 3. Pemetaan Prinsip Kuliah IMK ke Desain Dayform

### 3.1 Lima Prinsip Dasar Desain Interaksi (Week-02)
| Prinsip | Implementasi Konkret pada Dayform |
|---|---|
| **Visibility** | Kontrol utama (checkbox check-in di `/today`, tombol `+ Tambah Kebiasaan`, progres `3/5 selesai`) selalu terlihat di permukaan tanpa tersembunyi di dalam submenu berlapis. |
| **Feedback** | 1) Klik check-in langsung mengubah status kartu, ikon centang, dan progres bar secara instan.<br>2) Toast informatif muncul (mis. *"Kebiasaan 'Baca Buku' dicatat • Urungkan"*).<br>3) Validasi form menyorot field yang salah (border merah + pesan spesifik di bawah field, bukan sekadar *"Error!"*). |
| **Constraint** | 1) Tanggal masa depan pada riwayat 7 hari dinonaktifkan (*disabled*) sehingga pengguna tidak bisa check-in untuk besok.<br>2) Target mingguan (`weekly_target`) dibatasi `1-7` kali/minggu.<br>3) Tombol *Simpan* dicegah mengirim permintaan ganda (*loading/disabled state*) saat proses berlangsung. |
| **Consistency** | *Internal:* Warna primer, radius kartu, posisi tombol aksi (`Simpan` selalu di kanan/bawah primer, `Batal` sekunder), dan gaya ikon konsisten di seluruh halaman.<br>*External:* Menggunakan pola umum web modern (bottom nav di HP, sidebar di desktop, form label di atas input, toast di bawah/atas). |
| **Affordance** | Tombol check-in berbentuk lingkaran/kotak centang besar yang mengundang untuk diklik, tombol primer berlatar warna solid kontras tinggi, field input memiliki border & placeholder jelas, dan tautan dapat dibedakan dari teks biasa. |

### 3.2 Lima Prinsip Gestalt pada UI (Week-02 / Week-7)
| Prinsip Gestalt | Penerapan pada Layout Dayform |
|---|---|
| **Similarity** | Semua kartu kebiasaan memakai struktur visual seragam (ikon + judul + badge frekuensi + tombol check-in). Semua tombol destruktif (Hapus) memakai warna bahaya yang sama; aksi arsip memakai gaya netral. |
| **Proximity** | Label form ditempatkan tepat di atas input terkait (`gap: 4-6px`), sedangkan jarak antar-field lebih renggang (`gap: 16px`). Di kartu kebiasaan, ikon dan nama kebiasaan berdekatan, dipisahkan ruang kosong dari tombol check-in di sisi kanan. |
| **Enclosure** | Setiap kebiasaan dibungkus dalam *card* terpisah dengan border halus/surface berbeda. Ringkasan progres harian dan statistik streak dibungkus dalam *stat card* tersendiri agar mata langsung memisahkan ringkasan dan daftar tugas. |
| **Continuation** | Daftar kebiasaan tersusun vertikal berurutan (belum selesai di atas, selesai di bawah dengan gaya lebih tenang). Riwayat 7 hari di `/habits/:id` disusun horizontal berurutan dari kiri (6 hari lalu) ke kanan (hari ini). |
| **Figure & Ground** | Modal Tambah/Edit Kebiasaan dan Dialog Konfirmasi Hapus memakai *backdrop* gelap semi-transparan di belakang kartu modal putih/terang agar fokus pengguna terkunci pada aksi yang sedang berlangsung. |

### 3.3 Shneiderman's 8 Golden Rules & Emotional / Expressive Design (Week-02 / Week-5)
1. **Strive for consistency:** Tata letak, istilah (mis. selalu gunakan *"Kebiasaan"*, *"Arsipkan"*, *"Streak"*), dan umpan balik konsisten di semua rute.
2. **Enable to use shortcuts:** Di desktop, dukung navigasi `Tab`/`Enter`/`Space` untuk check-in dan submit form; tombol `+ Tambah Kebiasaan` langsung fokus ke input nama kebiasaan saat modal terbuka.
3. **Offer informative feedback:** Progres bar harian bergerak saat check-in; muncul pesan penyemangat ringan saat seluruh kebiasaan hari ini selesai (`"Semua kebiasaan hari ini beres!"`).
4. **Design dialog to yield closure:** Alur tambah kebiasaan, check-in, dan simpan pengaturan ditutup dengan umpan balik sukses yang jelas (modal menutup otomatis + toast konfirmasi + daftar langsung terbarui).
5. **Offer simple error handling:** Pesan error pakai bahasa Indonesia non-teknis, tepat di bawah field terkait, dan form **tidak pernah mengosongkan input** yang sudah diketik pengguna saat gagal submit.
6. **Permit easy reversal of actions:** Check-in bisa langsung dibatalkan dengan klik ulang atau klik *"Urungkan"* pada toast; kebiasaan yang tidak ingin tampil sementara bisa **Diarsipkan** (bisa dipulihkan) sebelum dihapus permanen.
7. **Support internal locus of control:** Pengguna bebas mengatur sendiri frekuensi (`Harian`, `Hari Tertentu`, `Target Mingguan`), zona waktu, dan mengedit/mengarsipkan kebiasaan kapan saja tanpa paksaan sistem.
8. **Reduce short-term memory load:** Di `/today`, pengguna hanya melihat kebiasaan yang jatuh tempo **hari ini** beserta kategori/ikon visualnya—tidak perlu mengingat jadwal seluruh minggu.

**Emotional & Expressive Design (Visceral, Behavioral, Reflective):**
- **Visceral (Kesan Pertama):** Palet warna hangat/bersih, kontras tinggi, tipografi jelas, kartu tidak penuh sesak (*generous whitespace*), dan pemilihan ikon/warna preset kebiasaan yang ekspresif.
- **Behavioral (Kegunaan Harian):** Check-in 1 klik yang cepat, responsif, dan bebas friksi (*low effort*).
- **Reflective (Kebanggaan & Motivasi / Persuasive Technology):** Menampilkan `Current Streak`, `Best Streak`, dan riwayat 7 hari tanpa menyalahkan pengguna saat bolong (anti-*feel guilty*).

### 3.4 Usability Goals & UX Goals (Week-01)
- **Effectiveness & Efficiency:** Check-in 1 klik; membuat kebiasaan baru cukup mengisi nama + pilih frekuensi (preset default sudah terisi).
- **Safety:** Konfirmasi eksplisit sebelum *Hapus Permanen* (menjelaskan bahwa riwayat check-in ikut terhapus), sementara *Arsipkan* dijadikan opsi aman yang tidak menghilangkan riwayat.
- **Learnability & Memorability:** Istilah sederhana tanpa jargon sistem, ikon + label teks di navigasi, urutan elemen konsisten.
- **UX Goals:** *Satisfying, Motivating, Helpful, Enjoyable* — menghindari *Frustrating, Feel Guilty, Feel Stupid, Annoying*.

---

## 4. Wireframe Teks per Halaman (Low-Fidelity Blueprint)

### 4.1 `/login` & `/register` (Auth)
Layout terpusat (*single card*), bersih, tanpa distraksi menu.

```text
+-----------------------------------------------+
|               [ Logo: Dayform ]               |
|      Bangun kebiasaan kecil setiap hari.      |
|                                               |
|  +-----------------------------------------+  |
|  | Masuk ke Dayform                        |  |
|  |                                         |  |
|  | Email                                   |  |
|  | [ nama@email.com                      ] |  |
|  | (pesan error spesifik jika tidak valid) |  |
|  |                                         |  |
|  | Kata Sandi                              |  |
|  | [ ••••••••••••               (Tampil) ] |  |
|  |                                         |  |
|  | [              Masuk                  ] |  |
|  |                                         |  |
|  | Belum punya akun? Daftar di sini        |  |
|  +-----------------------------------------+  |
+-----------------------------------------------+
```
- Pada `/register`, tambah field `Nama Lengkap` di atas `Email` dan `Konfirmasi Kata Sandi` (atau validasi panjang minimal 8 karakter dengan petunjuk jelas di bawah field sebelum submit — *Error Prevention*).

### 4.2 `/today` (Halaman Utama Hari Ini)
```text
Desktop: [Sidebar: Hari Ini | Kebiasaan | Pengaturan] | [Konten Utama]
Mobile : [Header] -> [Konten Utama] -> [Bottom Nav: Hari Ini | Kebiasaan | Pengaturan]

+---------------------------------------------------------------+
| Hari Ini                                  [ + Tambah Kebiasaan ]|
| Senin, 8 Desember • Asia/Jakarta                              |
|                                                               |
| +-----------------------------------------------------------+ |
| | Progres Hari Ini: 2 dari 4 selesai (50%)                  | |
| | [████████████░░░░░░░░░░░░]                                | |
| +-----------------------------------------------------------+ |
|                                                               |
| Belum Selesai (2)                                             |
| +-----------------------------------------------------------+ |
| | [Icon]  Baca Buku 15 Menit                     (   O   )  | |
| |         Belajar • Harian • Streak: 5 hari                 | |
| +-----------------------------------------------------------+ |
| +-----------------------------------------------------------+ |
| | [Icon]  Olahraga Ringan                        (   O   )  | |
| |         Kesehatan • Target 3x/minggu (1/3)                | |
| +-----------------------------------------------------------+ |
|                                                               |
| Selesai Hari Ini (2)                                          |
| +-----------------------------------------------------------+ |
| | [Icon]  Minum Air 2L                           (  [✓]  )  | |
| |         Kesehatan • Harian • Streak: 12 hari              | |
| +-----------------------------------------------------------+ |
+---------------------------------------------------------------+
```

### 4.3 `/habits` (Kelola Semua Kebiasaan & Arsip)
```text
+---------------------------------------------------------------+
| Kebiasaan Saya                            [ + Tambah Kebiasaan ]|
|                                                               |
| [ Tab: Aktif (4) ]   [ Tab: Diarsipkan (1) ]                  |
|                                                               |
| +-----------------------------------------------------------+ |
| | [Icon]  Baca Buku 15 Menit                                | |
| |         Belajar • Setiap hari • Streak: 5 hari            | |
| |         [ Lihat Detail ]   [ Edit ]   [ Arsipkan ]        | |
| +-----------------------------------------------------------+ |
| +-----------------------------------------------------------+ |
| | [Icon]  Olahraga Ringan                                   | |
| |         Kesehatan • 3x per minggu                         | |
| |         [ Lihat Detail ]   [ Edit ]   [ Arsipkan ]        | |
| +-----------------------------------------------------------+ |
+---------------------------------------------------------------+
```
- Di tab **Diarsipkan**, tombol aksinya menjadi `[ Pulihkan ]` dan `[ Hapus Permanen ]` (dengan dialog konfirmasi *Figure & Ground* sebelum menghapus).
- **Modal Tambah / Edit Kebiasaan:**
  - `Nama Kebiasaan` (wajib)
  - `Deskripsi Singkat` (opsional)
  - `Kategori`, `Ikon`, & `Warna` (pilihan preset visual yang cepat diklik)
  - `Frekuensi`: pilihan radio/segmented (`Setiap Hari`, `Hari Tertentu` [Sen-Min toggle], `Target Mingguan` [1-7x/minggu])

### 4.4 `/habits/:id` (Detail Kebiasaan, Streak & Backfill 7 Hari)
```text
+---------------------------------------------------------------+
| <- Kembali ke Kebiasaan                                       |
| [Icon] Baca Buku 15 Menit                  [ Edit ] [ Arsip ] |
| Belajar • Setiap hari                                         |
|                                                               |
| +-------------------+ +-------------------+ +---------------+ |
| | Streak Saat Ini   | | Streak Terbaik    | | 7 Hari Terakhir| |
| | 5 Hari            | | 12 Hari           | | 6 / 7 (86%)   | |
| +-------------------+ +-------------------+ +---------------+ |
|                                                               |
| Riwayat 7 Hari Terakhir (Ketuk tanggal untuk check-in/ubah)   |
| +-----------------------------------------------------------+ |
| |  Sel     Rab     Kam     Jum     Sab     Min     Hari Ini | |
| |  2/12    3/12    4/12    5/12    6/12    7/12      8/12   | |
| |  [✓]     [✓]     [ ]     [✓]     [✓]     [✓]       [ ]    | |
| +-----------------------------------------------------------+ |
| * Catatan: Hanya 7 hari terakhir yang dapat diubah.           |
+---------------------------------------------------------------+
```

### 4.5 `/settings` (Pengaturan Profil, Zona Waktu & Bahasa)
```text
+---------------------------------------------------------------+
| Pengaturan                                                    |
|                                                               |
| +-----------------------------------------------------------+ |
| | Profil Akun                                               | |
| | Nama Lengkap : [ Budi Santoso                         ]   | |
| | Email        : budi@email.com (terverifikasi/terdaftar)   | |
| |                                                           | |
| | Preferensi Waktu & Bahasa                                 | |
| | Zona Waktu   : [ Asia/Jakarta (WIB, UTC+7)         v ]   | |
| |                (Menentukan batas pergantian hari & streak)| |
| | Bahasa       : [ Bahasa Indonesia                  v ]   | |
| |                                                           | |
| |                                      [ Simpan Perubahan ] | |
| +-----------------------------------------------------------+ |
|                                                               |
| +-----------------------------------------------------------+ |
| | Sesi Akun                                                 | |
| | [ Keluar dari Akun ]                                      | |
| +-----------------------------------------------------------+ |
+---------------------------------------------------------------+
```

---

## 5. Empty State, Loading State, dan Error State

Prinsip IMK: Tidak boleh ada layar kosong yang membingungkan, indikator loading yang tidak jelas, atau pesan error generik.

| Kondisi | Desain pada Dayform |
|---|---|
| **Empty State: Pengguna baru di `/today` (0 kebiasaan)** | Ilustrasi/ikon sederhana + judul ramah: *"Belum ada kebiasaan untuk hari ini"* + subteks singkat: *"Mulai dari satu kebiasaan kecil yang mudah dilakukan setiap hari."* + tombol CTA utama **`+ Buat Kebiasaan Pertama`**. |
| **Empty State: Ada kebiasaan, tapi tidak ada yang jatuh tempo hari ini** | Pesan positif: *"Tidak ada jadwal kebiasaan hari ini. Nikmati waktu istirahatmu!"* + tautan ke `/habits` untuk melihat semua jadwal. |
| **Empty State: Tab Arsip kosong** | *"Belum ada kebiasaan yang diarsipkan."* (singkat & jelas). |
| **Loading State: Memuat halaman `/today` atau `/habits`** | *Skeleton loader* menyerupai bentuk kartu kebiasaan (menjaga stabilitas tata letak / *Continuation* & tidak berkedip kasar). |
| **Loading State: Submit form / Check-in** | Tombol berubah ke status *disabled* + teks/ikon proses singkat (mis. *"Menyimpan..."*) agar mencegah klik ganda (*Constraint*). |
| **Error State: Validasi Form** | Sorot border input dengan warna merah + pesan spesifik tepat di bawah field (mis. *"Nama kebiasaan minimal 2 karakter"*, *"Email atau kata sandi tidak cocok"*). Input pengguna **tetap dipertahankan** (tidak di-reset). |
| **Error State: Gagal Koneksi / Server (API Error)** | Banner/kartu error dengan bahasa non-teknis: *"Gagal memuat data kebiasaan. Periksa koneksi internetmu lalu coba lagi."* + tombol aksi langsung **`Coba Lagi`**. |

---

## 6. Responsivitas (~360px - Desktop) & Aksesibilitas

### 6.1 Responsivitas (Mobile-First)
- **Viewport minimum ~360px (HP):**
  - Tidak ada *horizontal scroll* pada halaman mana pun.
  - Kartu kebiasaan disusun bertumpuk penuh (*full-width stack*) dengan padding nyaman (`16px`).
  - Target sentuh (*tap target*) minimal `44x44px` untuk tombol check-in, navigasi bawah, dan tombol aksi agar akurat disentuh jari.
- **Tablet & Desktop (`>= 768px` / `>= 1024px`):**
  - Navigasi berpindah dari *Bottom Bar* ke *Left Sidebar* sehingga area vertikal konten lebih lega.
  - Ringkasan statistik pada `/habits/:id` berjajar 3 kolom; di mobile bertumpuk rapi atau grid 2+1.

### 6.2 Aksesibilitas & Keragaman Pengguna (Week-01 & Week-02)
- **Kontras Warna:** Teks utama menggunakan kontras tinggi (rasio minimal WCAG AA `>= 4.5:1`), warna status (hijau selesai, merah error) selalu disertai **ikon dan label teks**—bukan hanya warna saja (ramah bagi pengguna dengan gangguan penglihatan warna).
- **Label Form & Semantik HTML:** Setiap input memiliki `<label>` eksplisit (`for`/`id`), `aria-invalid` & pesan error terhubung saat validasi gagal, serta menggunakan elemen semantik (`<button>`, `<nav>`, `<main>`).
- **Navigasi Keyboard:** Seluruh kontrol interaktif dapat dicapai dengan `Tab`, memiliki *focus ring* yang jelas terlihat (`focus-visible`), dan modal bisa ditutup dengan tombol `Esc`.

---

## 7. Rencana Validasi Usability (Persiapan Fase 6 / Evaluasi IMK)

Sesuai materi **Pengumpulan Data (Pertemuan 6)**:
- **Uji Kegunaan (*Think Aloud / Usability Testing*):** Nanti setelah MVP berjalan di Fase 5/6, uji minimal 3 skenario tugas nyata (*Register -> Buat Kebiasaan -> Check-in di `/today` & Backfill di `/habits/:id`*) tanpa mendikte pengguna.
- **Evaluasi Kuantitatif:** Ukur persepsi pengguna menggunakan 6 dimensi **UEQ** (*Daya Tarik, Kejelasan, Efisiensi, Ketepatan, Stimulasi, Kebaruan*) untuk memastikan Dayform tidak hanya berfungsi secara teknis, tetapi juga nyaman digunakan.
