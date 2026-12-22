# GUIDEBOOK — Marriott AI Lost & Found Matching System

> Panduan lengkap penggunaan aplikasi untuk **Guest (User)**, **Housekeeping**, **Admin**, dan **Global Manager**.
> Academic prototype untuk UAS AI dalam Bisnis — bukan sistem resmi Marriott International. Semua data adalah simulasi.

---

## 1. Tentang Aplikasi

Aplikasi ini adalah sistem **Lost & Found** yang fokus pada satu tujuan: **membantu tamu menemukan kembali barangnya**. Alurnya sengaja dibuat sederhana:

**Lapor barang hilang / temuan → AI mencocokkan foto & deskripsi → Petugas memverifikasi → Tamu klaim → Barang dikembalikan.**

Yang membedakan dari buku catatan Lost & Found biasa:

- **AI Matching**: membandingkan **foto** (CLIP) dan **deskripsi multibahasa** (multilingual Sentence Transformers) untuk mencari kandidat barang temuan di **seluruh properti**, bukan hanya di properti tempat laporan dibuat.
- **Human-in-the-loop**: AI hanya memberi **rekomendasi**. Keputusan kepemilikan tetap oleh petugas (Admin) melalui verifikasi.
- **Akses berbasis role & properti**: Guest hanya melihat datanya sendiri; staf hanya propertinya; Global Manager mengelola properti & penugasan staf.
- **Tanpa dashboard/analitik di area pengguna** — setiap role langsung masuk ke halaman tugasnya.

### Empat Role

| Role | Halaman utama | Tugas inti |
|---|---|---|
| **Guest (User)** | `/guest/reports` | Lapor barang hilang, lihat kandidat AI, ajukan klaim, lacak pengembalian |
| **Housekeeping** | `/hk/found` | Mencatat barang temuan + foto, memperbarui lokasi & status penyimpanan |
| **Admin** | `/admin/matches` | Menyetujui/menolak kandidat AI, memverifikasi klaim, memproses pengembalian |
| **Global Manager** | `/gm/properties` | Mengelola properti & penugasan role/properti staf |

---

## 2. Alur Lengkap (End-to-End)

```
 ┌──────────────────────┐
 │  HOUSEKEEPING        │  menemukan barang di properti
 │  catat Barang Temuan │  (foto + deskripsi + lokasi penyimpanan)
 └──────────┬───────────┘
            │ found_items (status: stored)
            ▼
 ┌──────────────────────┐     foto + deskripsi
 │  GUEST               │──────────────────────┐
 │  buat Laporan Hilang │                      │
 └──────────┬───────────┘                      ▼
            │ lost_reports            ┌─────────────────────────┐
            │ (submitted)             │  AI MATCHING ENGINE     │
            ▼                         │  CLIP (visual)     60%  │
 ┌──────────────────────┐             │  Multilingual NLP  40%  │
 │  AI MATCHING otomatis│────────────►│  cosine similarity      │
 │  saat laporan dibuat │             │  skor 0–100 + level     │
 └──────────┬───────────┘             └────────────┬────────────┘
            │  top-6 kandidat disimpan              │
            ▼                                       │
 ┌──────────────────────┐                           │
 │  ADMIN               │◄──────────────────────────┘
 │  tinjau kandidat     │  Approve / Reject  →  match_results.review_status
 └──────────┬───────────┘
            │ Approved → laporan jadi "Match found", tamu dapat notifikasi
            ▼
 ┌──────────────────────┐
 │  GUEST               │  Submit claim (detail identifikasi tambahan)
 │  ajukan Klaim        │  → lost_report "Claim pending", found_item "Claim pending"
 └──────────┬───────────┘
            ▼
 ┌──────────────────────┐
 │  ADMIN               │  Verify claim → Approve (pilih Pickup / Shipping) atau Reject (wajib alasan)
 └──────┬────────┬──────┘
        │        │
   Reject│        │Approve
        ▼        ▼
  Claim Rejected   return_record dibuat (status: Claim Approved)
  found_item       lost_report "Resolved", found_item "Approved"
  kembali "Stored"        │
                          ▼
              ┌────────────────────────────┐
              │ RETURN PROCESSING (Admin)  │
              │ Claim Approved             │
              │   → Preparing for Return   │
              │   → Ready for Collection ──┐  (pickup)
              │   → Shipped (wajib resi) ──┤  (shipping)
              │   → Returned to Guest ◄────┘
              │   → Closed
              └────────────────────────────┘
                          │ setiap perubahan → notifikasi ke Guest
                          ▼
                    Barang kembali ke tamu, kasus selesai.
```

### 2.1 Rumus & Kategori AI

- **Visual similarity**: cosine similarity embedding gambar CLIP (0–100).
- **Text similarity**: cosine similarity embedding teks multilingual (0–100) dari `item_name + category + color + brand + description`.
- **Combined** = `0.6 × visual + 0.4 × teks` (bobot dapat diubah lewat `.env` / payload API).
- Jika salah satu modalitas tidak tersedia (mis. tanpa foto), bobot dinormalisasi ke modalitas yang ada.
- **High** ≥ 85 · **Medium** 65–84.99 · **Low** < 65.
- Kandidat disimpan maksimal **6 teratas** per laporan, diurutkan dari skor tertinggi.
- AI **tidak** menetapkan kepemilikan; hanya memberi rekomendasi.

> **Alur ringkas (versi terbaru):**
> - Guest dapat **langsung mengajukan klaim** pada kandidat AI yang belum ditolak petugas — tidak perlu menunggu persetujuan kandidat. Verifikasi manusia tetap terjadi saat Admin meninjau klaim.
> - Pengembalian lebih sederhana: *Preparing for Return* bersifat **opsional**; Admin bisa langsung memilih *Ready for Collection* (pickup) atau *Shipped* (shipping, wajib resi).
> - Status **Returned to Guest** otomatis **menutup kasus** (`closed`) — tidak ada langkah tambahan.
> - Jika kandidat AI ditolak atau klaim ditolak, tamu tetap dapat mengklaim kandidat lain yang belum ditolak (selama belum ada klaim aktif).

### 2.2 Arti Status

| Objek | Status | Arti |
|---|---|---|
| **Lost report** | `submitted` | Laporan terkirim, belum ada kandidat yang disetujui |
| | `match_found` | Ada kandidat AI yang disetujui petugas; tamu dapat klaim |
| | `claim_pending` | Tamu sudah mengajukan klaim, menunggu verifikasi admin |
| | `resolved` | Klaim disetujui; barang sedang/sudah dikembalikan |
| | `closed` | Pengembalian selesai & dikonfirmasi |
| **Found item** | `stored` | Tersimpan di Lost & Found, belum diklaim |
| | `matched` | Kandidat yang disetujui untuk minimal satu laporan |
| | `claim_pending` | Sedang diklaim tamu |
| | `approved` | Klaim disetujui, menunggu pengembalian |
| | `returned` | Sudah kembali ke tamu |
| | `unclaimed` | Tidak diambil / ditandai tidak diklaim |
| **AI match review** | `pending` → `approved` / `rejected` | Status peninjauan kandidat oleh petugas |
| **Claim** | `pending` → `approved` / `rejected` | Status verifikasi klaim |
| **Return record** | `claim_approved` → `preparing_for_return` → `ready_for_collection` → `returned_to_guest` → `closed` | Alur pengambilan di properti (pickup) |
| | `claim_approved` → `preparing_for_return` → `shipped` (wajib nomor resi) → `returned_to_guest` → `closed` | Alur pengiriman (shipping) |

---

## 3. Memulai Cepat

### 3.1 Membuka Aplikasi

- URL lokal: **http://127.0.0.1:5173**
- Halaman awal: **Landing page** (foto resort + penjelasan 3 langkah inti + daftar 6 properti).
- Klik **Sign in** atau **Report a lost item** di landing page.

### 3.2 Akun Demo (password semua: `Marriott#2026`)

| Role | Email | Halaman setelah login |
|---|---|---|
| Guest | `guest.ayu@marriott-demo.test` | My lost reports |
| Guest | `guest.daniel@marriott-demo.test` | My lost reports |
| Housekeeping | `hk.bali@marriott-demo.test` (juga `hk.jakarta`, `hk.singapore`, `hk.tokyo`, `hk.sydney`, `hk.london`) | Found items |
| Admin | `admin.bali@marriott-demo.test`, `admin.jakarta@marriott-demo.test` (+ 4 properti lain) | AI matching results |
| Global Manager | `manager@marriott-demo.test` | Property management |

**Login satu klik:** di halaman login, bagian *Demo accounts · one click* menyediakan tombol **Global Manager**, **Property Admin**, **Housekeeping**, dan **Guest** — langsung masuk tanpa mengetik.

### 3.3 Membuat Akun Guest Baru

1. Buka **Create an account** di halaman login.
2. Isi nama lengkap, email, password (min. 8 karakter, huruf besar & kecil, angka), konfirmasi password.
3. Klik **Create account**. Jika konfirmasi email Supabase aktif, cek inbox untuk memverifikasi.
   - Bila muncul pesan *batas pengiriman email Supabase tercapai* (rate limit email bawaan Supabase), gunakan akun demo atau minta admin mengonfirmasi akun Anda.
4. Akun baru **selalu** terdaftar sebagai Guest; role staf hanya diberikan oleh Global Manager.

---

## 4. Guidebook Guest (User / Tamu)

**Tujuan:** melaporkan barang yang hilang, menemukan kandidat yang cocok lewat AI, mengajukan klaim, dan melacak pengembalian.

### 4.1 Halaman "My lost reports" (halaman utama)

Setelah login Anda langsung berada di sini:

1. **Hero banner** dengan tombol **Report a lost item**.
2. **Pencarian** berdasarkan nama barang, kode laporan (`LST-2026-0001`), kategori, atau deskripsi.
3. **Filter status** laporan.
4. **Tabel laporan**: foto, nama barang, kode laporan, properti, tanggal hilang, jumlah kandidat AI + skor terbaik, status, dan tombol **Details**.
5. **Menu samping**: *Report Lost Item*, *My Reports*, *Claims & Returns*, *Notifications*.

### 4.1b Cari Barang Temuan (fitur baru)

Menu **Search Found Items** (`/guest/search`) menampilkan katalog barang temuan yang masih tersedia (`stored`/`matched`) dari seluruh properti:

1. Ketik kata kunci (nama barang, warna, merek, deskripsi, properti) atau pilih kategori.
2. Setiap kartu menampilkan foto barang, nama, kode `FND-…`, kategori, status, properti/kota/negara, dan tanggal ditemukan.
3. Jika Anda menemukan barang milik Anda, klik **"Ini barang saya — buat laporan"** — wizard laporan terbuka dengan detail **terisi otomatis** dari barang temuan tersebut (nama, kategori, warna, merek, deskripsi, properti). Lengkapi tanggal & lokasi kehilangan, foto, dan kontak, lalu kirim.
4. AI akan mencocokkan laporan baru Anda dengan barang tersebut; Anda kemudian dapat mengajukan klaim dan petugas memverifikasi bukti kepemilikan.

### 4.2 Melaporkan Barang Hilang (wizard 3 langkah)

Klik **Report Lost Item** di menu atau **Report a lost item** di hero.

**Langkah 1 — Item details**

| Field | Wajib | Tips |
|---|---|---|
| Item name | ✅ | Spesifik: "Tas ransel hitam kanvas" lebih baik dari "tas" |
| Category | ✅ | Pilih kategori yang paling mendekati |
| Color / Brand | – | Sangat membantu pencocokan visual & teks |
| Description | ✅ min. 10 karakter | Sertakan ciri khas, isi barang, stiker, kerusakan. Bahasa Indonesia atau English sama-sama didukung |

Klik **Continue**. Jika ada yang kurang, pesan error muncul di bawah field.

**Langkah 2 — Where & when**

| Field | Wajib | Keterangan |
|---|---|---|
| Lost date | ✅ | Tidak boleh di masa depan |
| Property | ✅ | Properti tempat Anda menginap/terakhir melihat barang |
| Last seen location | – | contoh: Lobby Lounge, Room 1204 |

> AI tetap mencari kandidat di **seluruh properti** meskipun Anda memilih satu properti.

**Langkah 3 — Photo & contact**
- **Photo**: opsional tetapi **sangat disarankan** — JPEG/PNG/WEBP, maksimal 5 MB. Foto asli dengan pencahayaan baik memberi skor visual yang jauh lebih akurat. Foto disimpan di bucket privat; hanya Anda dan petugas berwenang yang dapat melihatnya.
- **Email** (default email akun) dan **Phone** (opsional).
- Panel kanan menampilkan **Live summary** (ringkasan yang Anda isi) dan penjelasan **What happens next**.

Klik **Submit report & run AI matching**. Sistem akan:
1. Menyimpan laporan dan memberi kode unik (`LST-YYYY-NNNN`).
2. Mengunggah foto (bila ada).
3. Menjalankan AI matching otomatis (10–20 detik saat pertama kali).
4. Mengarahkan Anda ke halaman detail laporan berisi kandidat + skor.

### 4.3 Halaman Detail Laporan & Kandidat AI

- **Hero banner**: nama barang, kode laporan, waktu lapor, deskripsi singkat, tombol **Back** dan **Re-run AI matching**.
- **AI match candidates**: daftar kandidat (maks. 6) diurutkan skor gabungan. Setiap kartu menampilkan:
  - foto barang temuan (hanya foto kandidat yang cocok dengan laporan Anda yang dapat Anda lihat),
  - nama barang, kode (`FND-YYYY-NNNN`), properti/kota/negara, tanggal ditemukan,
  - status barang temuan + status review (`Pending review` / `Approved` / `Rejected`),
  - **ring skor gabungan** dan bar **Visual similarity (CLIP)** serta **Text similarity (multilingual)**,
  - tombol **Submit claim** muncul pada kandidat yang belum ditolak petugas (**Pending review** maupun **Approved**), selama belum ada klaim aktif dan barang belum dikembalikan.
- **Ringkasan barang** di sisi kanan: status, kategori, properti, lokasi terakhir, tanggal hilang, warna/merek, deskripsi.
- **Review timeline**: riwayat kandidat yang disetujui/ditolak.

**Catatan:** tombol klaim **tidak muncul** untuk kandidat yang masih *Pending review*. Tunggu petugas meninjau (Anda akan menerima notifikasi "Matching reviewed").

### 4.4 Mengajukan Klaim

1. Pada kartu kandidat yang sudah **Approved**, klik **Submit claim**.
2. Tulis **Additional identification details** (minimal 10 karakter) — jelaskan hal yang hanya diketahui pemilik sah: isi barang, stiker, goresan, nomor seri, dll.
3. Klik **Submit claim** di dalam modal.
4. Setelah berhasil, Anda otomatis diarahkan ke halaman **Claims & returns** dan menerima notifikasi *Claim submitted*.

Aturan:
- Satu laporan hanya boleh memiliki **satu klaim aktif** (pending/approved).
- Klaim hanya untuk kandidat hasil AI matching yang belum ditolak petugas (kandidat berstatus *Pending review* atau *Approved*). Petugas tetap memverifikasi bukti kepemilikan sebelum menyetujui klaim.
- Klaim bisa **disetujui** atau **ditolak** (dengan alasan) oleh admin properti tempat barang ditemukan.

### 4.5 Halaman "Claims & returns"

Dua tab:
- **My claims** — daftar klaim Anda: foto & nama barang temuan, kode laporan, properti, status klaim (`Pending Verification` / `Claim Approved` / `Claim Rejected`), detail verifikasi Anda, catatan petugas (bila ada), waktu submit/review.
- **Return tracking** — timeline visual pengembalian:
  - Pickup: *Claim Approved → Ready for Collection → Returned to Guest* (selesai otomatis)
  - Shipping: *Claim Approved → Shipped → Returned to Guest* (selesai otomatis)
  - Tahap *Preparing for Return* bersifat opsional jika barang perlu disiapkan lebih dulu.
  - Bila status **Ready for Collection**, muncul instruksi pengambilan di properti (alamat & kode laporan).
  - Bila **Shipped**, nomor resi tampil.

### 4.6 Notifications

- Ikon lonceng di kanan atas menampilkan jumlah belum dibaca dan daftar terbaru; klik untuk menandai sudah dibaca.
- Halaman **Notifications** menampilkan seluruh riwayat; tombol **Mark all as read** menandai semua.
- Notifikasi yang dikirim: laporan terkirim, kandidat ditemukan (potential match), hasil review kandidat, klaim terkirim, klaim disetujui/ditolak, barang disiapkan, siap diambil, dikirim (dengan resi), barang dikembalikan, status pengembalian berubah.

### 4.7 Tips agar Cepat Ketemu

1. **Foto jelas** lebih berpengaruh dari deskripsi panjang — ambil barang dari sudut yang sama seperti kemungkinan petugas memotretnya.
2. Tulis merek & warna; ini dipakai untuk embedding teks.
3. Gunakan **Re-run AI matching** setelah beberapa hari — barang temuan baru mungkin sudah dicatat housekeeping.
4. Jika kandidat ditolak petugas, Anda tetap dapat mengklaim kandidat lain yang disetujui selama belum ada klaim aktif.

---

## 5. Guidebook Housekeeping

**Tujuan:** mencatat barang temuan dengan data yang lengkap dan menyimpannya di lokasi yang dapat ditemukan kembali.

### 5.1 Halaman "Found items"

Setelah login Anda langsung berada di halaman ini (hero banner dengan nama properti Anda):

- Tombol utama **Record found item**.
- **Pencarian** (nama barang, kode `FND-...`, deskripsi, merek) dan **filter status**.
- **Tabel**: foto, nama, kode, kategori, tanggal ditemukan, properti, lokasi penyimpanan, jumlah kandidat match, status, tombol **View** & **Update**.
- **Menu samping**: *Found Items*, *Record Found Item*, *Notifications*.

Housekeeping hanya melihat barang temuan di **properti yang ditugaskan** kepadanya.

### 5.2 Mencatat Barang Temuan

Klik **Record Found Item** (menu samping atau tombol hero) → modal **Record a found item** terbuka.

| Field | Wajib | Tips |
|---|---|---|
| Item name | ✅ | Nama spesifik, contoh: "Black Nikon DSLR camera" |
| Category | ✅ | Pilih yang paling sesuai |
| Found date | ✅ | Tidak boleh di masa depan |
| Color / Brand | – | Membantu AI text matching |
| Found location | – | Room 1204, Lobby Lounge, dll. |
| Storage location | – | Tempat penyimpanan fisik, mis. "Lost & Found Room B-01", "Safe Deposit Box C-03" |
| Description | ✅ min. 10 karakter | Jelaskan ciri visual: warna, bahan, merek, kondisi, isi barang |
| Item photo | ✅ | JPEG/PNG/WEBP maksimal 5 MB; wajib |

Klik **Save found item**. Sistem memberi kode unik `FND-YYYY-NNNN`, mengunggah foto ke bucket privat, dan **langsung menghitung embedding AI** (foto + teks) sebagai cache agar pencocokan cepat.

### 5.3 Melihat Detail & Memperbarui Barang

- **View** → melihat detail lengkap + foto.
- **Update** → mengubah:
  - **Storage location** (bebas diubah kapan saja).
  - **Item status** — housekeeping hanya boleh memilih **Stored** atau **Unclaimed**, dan hanya selama status barang masih `stored`/`unclaimed`. Setelah barang diproses admin (`matched`, `claim_pending`, `approved`, `returned`), housekeeping tidak dapat mengubah statusnya.

### 5.4 Praktik Terbaik Housekeeping

1. Foto barang di latar polos dan pencahayaan terang — foto yang sama akan dibandingkan CLIP dengan foto tamu.
2. Tulis merek/warna di deskripsi walaupun sudah ada field terpisah; deskripsi lebih lengkap = skor teks lebih baik.
3. Segera catat barang begitu ditemukan; semakin cepat tercatat, semakin cepat guest mendapat notifikasi kandidat.
4. Pastikan **storage location** akurat — admin & tamu akan diarahkan ke lokasi tersebut saat pengambilan.
5. Gunakan status **Unclaimed** bila barang sudah lama tidak diklaim dan akan dipindahkan/didonasikan sesuai SOP properti.

---

## 6. Guidebook Admin (Lost & Found Admin)

**Tujuan:** menjadi pengambil keputusan manusia — meninjau kandidat AI, memverifikasi klaim, dan memproses pengembalian barang di properti yang ditugaskan.

Admin hanya melihat data untuk **propertinya sendiri** (laporan, barang temuan, klaim, pengembalian). Untuk kandidat AI, admin dapat meninjau kandidat yang laporannya **atau** barang temuannya berada di propertinya. Klaim & pengembalian hanya dapat diputuskan oleh admin properti **tempat barang ditemukan**.

### 6.1 Menu

- **AI Matches** (halaman utama `/admin/matches`) — antrean peninjauan kandidat AI.
- **Claims** — verifikasi klaim tamu.
- **Returns** — proses pengembalian & pengiriman.
- **Lost Reports** — daftar laporan kehilangan properti (bisa dibuka detail & jalankan AI matching).
- **Found Items** — daftar barang temuan properti (View/Update status).
- **Notifications**.

### 6.2 Meninjau Kandidat AI (AI Matches)

Kolom tabel:

| Kolom | Keterangan |
|---|---|
| Lost report → Found item | Nama barang laporan → barang temuan, kode `LST-...` & `FND-...` |
| Route | Properti laporan → properti barang temuan; badge **Cross-property** jika berbeda properti |
| Visual / Text / Combined | Skor 0–100; Combined = 0.6×visual + 0.4×teks |
| Review | `Pending review` / `Approved` / `Rejected`, plus nama peninjau |

Filter: pencarian teks, level (`High/Medium/Low`), status review.
Aksi untuk kandidat **Pending**:
- **Approve** — kandidat valid; sistem mengubah found item menjadi `matched`, memberi tahu tamu bahwa kandidat disetujui dan tamu dapat mengajukan klaim.
- **Reject** — kandidat tidak sesuai.
- **Report** — membuka halaman detail laporan (foto laporan, kandidat lain, timeline).

Kriteria penilaian yang disarankan:
1. Bandingkan **foto** barang temuan dengan foto laporan — apakah warna, bentuk, merek, dan ciri khas cocok?
2. Cocokkan **deskripsi** — isi barang, kerusakan, stiker, atau aksesori.
3. Waspadai **barang mirip namun berbeda** (mis. dua tas ransel hitam merek berbeda) — lihat detail foto, jangan hanya mengandalkan skor.
4. Skor rendah (< 65) biasanya bukan kandidat; namun jika ada bukti kuat dari foto/deskripsi, admin tetap boleh menilai secara manual.
5. Pastikan barang temuan belum dikembalikan/diklaim untuk laporan lain (statusnya masih `stored`/`matched`).

Dari halaman **Lost Reports → Review** Anda juga dapat:
- melengkapi/menjalankan ulang AI matching untuk laporan properti Anda (tombol **Run / Re-run AI matching** di hero),
- membaca kontak tamu (email/telepon) untuk keperluan koordinasi.

### 6.3 Verifikasi Klaim (Claims)

Daftar klaim menampilkan: item, guest, kode laporan, properti, waktu submit, status klaim, status pengembalian, dan tombol **Verify** (untuk yang pending) atau **View**.

Klik **Verify / View** untuk membuka modal **Claim verification**:
- foto & detail barang temuan,
- data tamu (nama, email),
- **Guest verification details** — bukti kepemilikan yang ditulis tamu (bagian paling penting untuk dinilai),
- riwayat keputusan bila klaim sudah diproses.

**Keputusan:**
1. **Approve claim**
   - Pilih **Return method**: *Pickup at property* atau *Shipping*.
   - Pilih **Status pengembalian langsung** (mempersingkat langkah): **Ready for Collection — siap diambil (default)**, **Shipped — kirim sekarang (wajib nomor resi)**, **Preparing for Return**, atau **Claim Approved — proses nanti di Returns**.
   - Isi **Review notes** (opsional) — gunakan tombol **Quick fill** untuk menambahkan kalimat standar.
   - Klik **Confirm approval**.
   - Efek: klaim `approved`, laporan `resolved`, barang temuan `approved`, dibuat **return record** dengan status yang dipilih; tamu langsung menerima notifikasi yang sesuai (*Claim approved* + *Item ready for collection* / *Return status updated* berisi resi / *Item being prepared for return*). Setelah disetujui, muncul banner **"Buka Returns"** untuk melanjutkan bila perlu.
2. **Reject claim**
   - **Rejection reason wajib diisi** — alasan ini dikirim ke tamu melalui notifikasi & tampil di halaman klaim tamu.
   - Klik **Confirm rejection**.
   - Efek: klaim `rejected`, laporan kembali ke `match_found` (tamu masih bisa mengklaim kandidat lain yang disetujui), barang temuan kembali ke `stored`.

Panduan menilai bukti: setujui bila detail tamu sesuai dengan barang temuan (isi, ciri, nomor seri, foto tambahan). Tolak bila detail tidak cocok, terlalu umum, atau bertentangan — tulis alasan yang jelas dan sopan.

### 6.4 Memproses Pengembalian (Returns)

Daftar pengembalian menampilkan item, tamu, properti, metode (pickup/shipping), nomor resi, status, waktu update, dan tombol **Update status** (atau **View** bila sudah `Closed`).

Klik **Update status** untuk membuka modal **Return processing**:
- Ringkasan barang, tamu, properti, penyimpanan, tracking, waktu kembali.
- **Next return status**: hanya transisi yang diizinkan yang muncul.
- **Tracking number**: wajib diisi saat memilih **Shipped**.
- **Notes**: catatan untuk tamu/instruksi pengambilan.
- **History**: jejak perubahan status.

**Transisi yang diizinkan:**

| Dari | Ke | Catatan |
|---|---|---|
| Claim Approved | Ready for Collection | Langsung untuk *pickup*; tamu diberi tahu mengambil di properti |
| Claim Approved | Shipped | Langsung untuk *shipping*; **wajib nomor resi** |
| Claim Approved | Preparing for Return | Opsional, bila barang perlu disiapkan dulu |
| Claim Approved | Returned to Guest | Barang sudah diserahkan langsung ke tamu |
| Preparing for Return | Ready for Collection / Shipped / Returned to Guest | Tahap persiapan selesai |
| Ready for Collection | Returned to Guest | Barang sudah diterima tamu |
| Shipped | Returned to Guest | Paket sudah diterima tamu |
| Returned to Guest | *(otomatis `closed`)* | Kasus selesai otomatis — tidak perlu langkah tambahan |

Efek otomatis: saat **Returned to Guest**, found item menjadi `returned`, `returned_at` terisi, dan laporan langsung **`closed`** (kasus otomatis ditutup). Setiap perubahan mengirim notifikasi ke tamu.

### 6.5 Mengelola Barang Temuan (Found Items — mode Admin)

- Melihat barang temuan di properti sendiri + membuat barang temuan baru (sama seperti housekeeping).
- **Update** dapat mengubah **storage location** dan **semua status** (`stored`, `unclaimed`, `matched`, `claim_pending`, `approved`, `returned`) sesuai kewenangan.
- **Lost Reports**: daftar laporan kehilangan di properti; filter status/pencarian; tombol **Review** membuka detail laporan + kandidat + tombol run matching.

---

## 7. Guidebook Global Manager

**Tujuan:** memastikan jaringan properti dan akun staf dikelola dengan benar. Tidak ada dashboard statistik di role ini — fokus pada dua halaman:

### 7.1 Properties (`/gm/properties`)

- Tabel properti: foto, nama, alamat, kode, kota/negara, zona waktu, tanggal dibuat.
- **Add property**: isi nama properti (min. 3 karakter), kode (2–20 karakter huruf/angka/tanda hubung, unik, otomatis huruf besar), country, city, timezone (mis. `Asia/Makassar`), address. Klik **Create property**.
- **Edit**: mengubah data properti; kode harus tetap unik.
- **Delete**: ditolak dengan pesan jelas bila properti masih memiliki pengguna, laporan, atau barang temuan (FK). Hapus hanya properti yang benar-benar kosong.

### 7.2 Users & Roles (`/gm/users`)

- Daftar seluruh akun dengan filter **role** dan **properti**, serta pencarian nama/email.
- **Manage** membuka modal:
  - **Full name**, **Phone**
  - **Role**: Guest / Housekeeping / Admin / Global Manager
  - **Property assignment**: **wajib** untuk Housekeeping & Admin; opsional untuk Guest & Global Manager.
- Aturan penting:
  - Role staf tidak pernah bisa diberikan lewat pendaftaran publik; hanya Global Manager yang dapat mengubahnya.
  - Perubahan role/properti berlaku pada permintaan berikutnya pengguna (cache sesi ±8 detik).
  - Semua perubahan tercatat di audit log (`update_user_assignment`).
  - Guest tidak dapat mengubah role/property miliknya sendiri (dijaga trigger database).

### 7.3 Notifications

Menerima notifikasi untuk aktivitas yang relevan dengan akunnya. Untuk memantau aktivitas operasional, gunakan halaman **AI Matches** dan **Claims** yang tersedia di menu Global Manager (akses lintas properti).

### 7.4 Rekomendasi Konfigurasi

1. Buat properti terlebih dahulu sebelum membuat/menugaskan staf.
2. Tetapkan minimal satu **Admin** per properti yang memiliki barang temuan (klaim diputuskan oleh admin properti barang ditemukan).
3. Housekeeping cukup diberi properti tempat ia bekerja.
4. Gunakan akun terpisah untuk tiap staf — jangan berbagi akun.

---

## 8. Akun Uji & Skenario Demo (5–7 menit)

Data seed sudah berisi skenario nyata:

- **Ayu** (`guest.ayu@...`): tas ransel hitam hilang di **Bali**, ditemukan di **Jakarta** → klaim disetujui (shipping) → **Closed**; kamera DSLR (Daniel) → **Ready for Collection**; kacamata (Ayu) → **Preparing for Return**; jam tangan (Ayu) → kandidat disetujui, **menunggu klaim** (cocok untuk demo klaim langsung).
- **Daniel** (`guest.daniel@...`): dompet coklat → klaim **ditolak**; botol biru → **Returned to Guest** (belum ditutup).

**Urutan demo yang disarankan:**
1. **Guest (Ayu)** login → *My Reports* → buka laporan "Jam tangan silver" → tunjukkan kandidat AI (skor visual/teks/gabungan, ring skor) → *Submit claim* → otomatis ke *Claims & returns*.
2. **Admin Bali** login → *Claims* → *Verify* klaim Jam tangan → **Approve (pickup)**.
3. Masih sebagai Admin → *Returns* → update *Preparing for Return* → *Ready for Collection*.
4. **Guest** cek *Return tracking* → timeline berubah & notifikasi masuk.
5. **Housekeeping Bali** login → *Found items* → *Record found item* dengan foto → tunjukkan barang langsung muncul & embedding AI dibuat.
6. **Guest (Daniel)** login → *Report Lost Item* → isi wizard 3 langkah + foto → submit → AI matching berjalan otomatis → kandidat muncul → (opsional) Admin tinjau kandidat baru → Guest klaim.
7. **Global Manager** login → *Properties* → tambah/edit properti; *Users & Roles* → ubah role staf.

Akun baru untuk uji registrasi: buat dari halaman *Create an account* (butuh konfirmasi email) atau minta admin mengonfirmasi; untuk demo gunakan akun di atas.

---

## 9. Cara Kerja Teknis (Ringkas untuk Presentasi)

```
React SPA (Vite+TS+Tailwind, :5173)
   │  login/session JWT → Supabase Auth
   │  REST + Bearer token → Flask API (:5000)
   ▼
Flask API
   ├─ verifikasi JWT ke Supabase Auth, muat profil (role, property_id)
   ├─ otorisasi server-side per role + properti di setiap endpoint
   ├─ PostgreSQL Supabase (session pooler, role postgres) — 9 tabel + RLS
   ├─ Supabase Storage private (lost-item-images, found-item-images) via signed URL
   └─ AI Matching Service (:8001)
         ├─ CLIP openai/clip-vit-base-patch32 → image embedding 512-d
         ├─ paraphrase-multilingual-MiniLM-L12-v2 → text embedding 384-d
         └─ cosine similarity + combined 0.6/0.4 + level high/medium/low
```

- **Embedding cache** (`item_embeddings`) dihitung saat upload laporan/barang sehingga matching cepat & guest tetap bisa dicocokkan dengan foto properti lain tanpa akses Storage lintas properti.
- **Keamanan**: RLS aktif di semua tabel; guest hanya data sendiri; staf per properti; trigger database mencegah guest mengubah role/property/email; bucket privat + signed URL; validasi file (MIME, ukuran ≤ 5 MB, isi gambar); audit log untuk aksi penting; notifikasi in-app.
- **Evaluasi AI** (dataset berlabel 10 laporan × 9 barang): Top-1 Accuracy 1.00, Recall@5 1.00, FMR@high 0%, FMR@medium 1.22% (lihat `ai-service/evaluation/evaluation_results.json`).

---

## 10. Troubleshooting & FAQ

| Gejala | Penyebab & Solusi |
|---|---|
| "email rate limit exceeded" saat daftar | Batas pengiriman email bawaan Supabase. Gunakan akun demo, atau minta admin mengonfirmasi akun via database, atau atur SMTP sendiri di Supabase Dashboard. |
| Login berhasil tapi halaman terasa lambat 5–10 detik | Latensi round-trip database ke region Supabase (`eu-west-1`) dari mesin lokal. Tunggu indikator selesai; untuk produksi tempatkan backend di region yang sama. |
| Tombol **Submit claim** tidak muncul | Kandidat masih *Pending review* (tunggu admin), sudah ada klaim aktif, atau barang sudah dikembalikan/unclaimed. |
| Klaim ditolak | Baca **Staff notes** di halaman Claims; Anda dapat mengklaim kandidat lain yang sudah disetujui untuk laporan yang sama (selama belum ada klaim aktif). |
| Foto tidak tampil / "No photo" | Signed URL berumur 10 menit — muat ulang halaman. Pastikan foto lolos validasi (JPEG/PNG/WEBP ≤ 5 MB). |
| "Hasil matching ini di luar properti yang ditugaskan" | Admin hanya dapat meninjau kandidat yang laporan atau barang temuannya berada di propertinya. Admin properti barang ditemukan yang memverifikasi klaim. |
| "Klaim ini bukan untuk barang pada properti yang ditugaskan" | Klaim harus diputuskan admin properti **tempat barang ditemukan** (atau Global Manager). |
| "Halaman tidak ditemukan" / diarahkan kembali | Role tidak berhak atas halaman tersebut; setiap role diarahkan ke halaman utamanya masing-masing. |
| Housekeeping tidak bisa mengubah status | Status barang sudah diproses admin, atau housekeeping mencoba status selain `stored`/`unclaimed`. |
| Lupa password | Gunakan tautan **Forgot password** di halaman login (butuh email terkirim; jika terkena rate limit, minta admin). |

---

## 11. Referensi Cepat (Peta Halaman)

| Halaman | URL | Role |
|---|---|---|
| Landing | `/` | Publik |
| Login / Register / Forgot / Reset | `/login`, `/register`, `/forgot-password`, `/reset-password` | Publik |
| My lost reports | `/guest/reports` | Guest |
| Cari barang temuan | `/guest/search` | Guest |
| Report lost item (wizard) | `/guest/new` (`?from=<id>` terisi otomatis dari katalog) | Guest |
| Detail laporan + kandidat | `/guest/reports/:id` | Guest |
| Claims & returns | `/guest/claims` | Guest |
| Notifications | `/notifications` | Semua |
| Found items | `/hk/found` (`?new=1` membuka modal) | Housekeeping |
| AI matching results | `/admin/matches` | Admin, Global Manager |
| Claims | `/admin/claims` | Admin, Global Manager |
| Returns | `/admin/returns` | Admin, Global Manager |
| Lost reports | `/admin/reports`, `/admin/reports/:id` | Admin, Global Manager |
| Found items (admin) | `/admin/found` | Admin, Global Manager |
| Property management | `/gm/properties` | Global Manager |
| Users & roles | `/gm/users` | Global Manager |

---

*Guidebook ini disusun untuk prototipe akademik UAS AI dalam Bisnis. Untuk detail teknis instalasi & pengujian, lihat `README.md`, `docs/TEST_REPORT.md`, `docs/DEPLOYMENT.md`, dan `docs/PHASE1_AUDIT.md`.*
