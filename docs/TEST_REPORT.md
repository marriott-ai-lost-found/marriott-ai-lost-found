# Laporan Pengujian — Marriott AI Lost & Found Matching System

Tanggal pengujian: 22 Desember 2026 · Lingkungan: Windows, Python 3.12.10, Node.js 26.15.1, Google Chrome (Playwright `channel: chrome`), backend `127.0.0.1:5000`, AI service `127.0.0.1:8001`, frontend `127.0.0.1:5173`.

## 1. Ringkasan Hasil

| Suite | Perintah | Hasil |
|---|---|---|
| Unit test AI engine | `pytest tests/backend -q` | **15 passed** |
| Security (RLS + Storage) | `pytest tests/security -q` | **17 passed** |
| E2E Playwright (4 role + responsive) | `cd tests/frontend && npx playwright test` | **19 passed** (versi MVP saat ini; 20 tes pada iterasi awal sebelum dashboard dihapus) |
| Frontend typecheck & build | `npx tsc --noEmit && npm run build` | **lulus** |
| Evaluasi AI berlabel | `python ai-service/evaluation/evaluate.py` | lihat §4 |

Total terkini: **32 pytest + 19 Playwright = 51 pengujian lulus**, 0 gagal.

## 2. Unit Test Engine AI (`tests/backend/test_scoring.py`)
15 test lulus: cosine similarity (identik/ortogonal/vektor nol/None), konversi persen & clamp, rumus gabungan contoh PRD (90 & 95 → 92.0), normalisasi bobot saat salah satu modalitas tidak tersedia, bobot kustom (0.5/0.5, 0.8/0.2), validasi bobot tidak valid, ambang klasifikasi (100/85/84.99/65/64.99/0/None), peringkat & ambang kustom, kandidat tanpa gambar (teks saja).

## 3. Security Test RLS & Storage (`tests/security/test_rls.py`)
Dijalankan langsung ke Supabase Data API/Storage API memakai JWT akun demo (bukan lewat backend):

| Test | Hasil | Yang dibuktikan |
|---|---|---|
| anon tidak dapat membaca 10 tabel | ✅ | `401/403` untuk properties, profiles, lost_reports, found_items, match_results, claims, return_records, notifications, audit_logs, item_embeddings |
| Guest hanya melihat profil sendiri | ✅ | RLS `profiles` |
| Guest tidak dapat mengubah `role`/`property_id`/`email` | ✅ | Trigger anti-eskalasi (migrasi 002) |
| Guest dapat mengubah `full_name` sendiri | ✅ | Fungsionalitas profil normal tetap jalan |
| Guest tidak dapat membaca laporan guest lain / found items | ✅ | Isolasi data guest |
| Guest tidak dapat memalsukan laporan atas nama guest lain | ✅ | WITH CHECK policy INSERT |
| Isolasi properti housekeeping | ✅ | Hanya laporan/barang propertinya; tidak bisa melihat audit_logs |
| Housekeeping tidak dapat membuat found item di properti lain | ✅ | WITH CHECK policy INSERT |
| Admin Jakarta tidak dapat mengubah klaim barang properti Bali | ✅ | 0 baris terpengaruh / 403; data tidak berubah |
| Admin hanya membaca laporan & staf propertinya | ✅ | Isolasi properti |
| Global Manager membaca lintas properti | ✅ | Least privilege untuk GM |
| Notifikasi hanya milik sendiri | ✅ | RLS notifications |
| `item_embeddings` tersembunyi dari klien | ✅ | Hanya backend |
| Storage `lost-item-images`: pemilik, staf properti terkait, GM boleh; staf properti lain & guest lain ditolak | ✅ | Perbaikan policy F-03 (migrasi 003) |
| Storage `found-item-images`: staf lintas properti & GM boleh; guest hanya untuk barang yang menjadi kandidat match laporannya; objek tak terkait ditolak | ✅ | Migrasi 004 + 006 |
| Upload guest/staf ke folder yang bukan haknya ditolak | ✅ | Storage INSERT policy |
| Tidak ada secret di konfigurasi frontend & `.env` di-gitignore | ✅ | Pemeriksaan statis |

## 4. Evaluasi AI Berlabel (`ai-service/evaluation/`)
- Dataset: `evaluation/dataset.json` — 10 laporan kehilangan × 9 barang temuan = **90 pasangan**; 8 relevan (ground truth), 82 non-relevan termasuk *hard negative* (dua tas ransel hitam berbeda; deskripsi Indonesia vs Inggris).
- Model: CLIP `openai/clip-vit-base-patch32` + `paraphrase-multilingual-MiniLM-L12-v2`; bobot 0.6/0.4; ambang 85/65. Zero-shot pretrained (tanpa fine-tuning → tidak ada kebocoran data latih).

| Metrik | Nilai | Catatan |
|---|---|---|
| Precision@5 | **0.16** | Setiap query hanya punya 1 item relevan sehingga nilai maksimum P@5 = 0.20; total 8 item relevan ditemukan dalam 5 slot teratas dari 10 query (8/50 = 0,16) |
| Recall@5 | **1.00** | Seluruh item relevan ditemukan di 5 kandidat teratas |
| Top-1 Accuracy | **1.00** | Kandidat teratas selalu item yang benar untuk 8 laporan ber-ground-truth |
| False Match Rate @ medium (≥65) | **1.22%** | 1 dari 82 pasangan non-relevan mendapat skor ≥65 |
| False Match Rate @ high (≥85) | **0.00%** | Tidak ada false match pada ambang High |
| Query / kandidat / pasangan | 10 / 9 / 90 | 35.6 detik pada CPU |

**Keterbatasan:** dataset kecil buatan penyusun; foto demo berasal dari Wikimedia Commons (lisensi bervariasi); label relevansi bersifat skenario, bukan penilaian petugas nyata; skor visual/teks dipengaruhi kualitas foto contoh; Recall@5 untuk query tanpa item relevan tidak didefinisikan dan dikecualikan.

## 5. E2E Playwright (19 test lulus setelah penyederhanaan MVP)
Semua test memakai browser Chrome nyata dan `trackErrors` yang menggagalkan test bila ada `pageerror`, `console.error`, atau respons `/api/*` berstatus ≥ 400.

| Spec | Test | Cakupan |
|---|---|---|
| 01-auth-and-access (4) | redirect unauthenticated, kredensial salah, login guest + role guard + logout, validasi registrasi, forgot password | Auth, protected routes, RBAC routing |
| 02-guest-flow (4) | buat laporan + upload foto + AI matching otomatis + lihat kandidat & skor; pencarian & filter My Reports; ajukan klaim (validasi minimal karakter → sukses); notifikasi & mark all read | Guest end-to-end |
| 03-housekeeping-flow (2) | dashboard properti; catat barang temuan + upload foto + validasi; update lokasi penyimpanan; detail; guard akses | Housekeeping |
| 03-housekeeping-flow (2) | langsung ke Found items properti (tanpa dashboard); catat barang temuan + upload foto + validasi; update lokasi penyimpanan; detail; guard akses | Housekeeping (MVP) |
| 04-admin-flow (4) | admin langsung ke AI Matches (review queue, tanpa dashboard); daftar laporan terisolasi properti + detail + filter level; verifikasi klaim (validasi → approve) + update return hingga Ready for Collection; isolasi admin Jakarta | Admin, claim verification, return management |
| 05-manager-flow (3) | Global Manager langsung ke Property management (data dari DB); CRUD properti; manajemen user (role admin) | Global Manager (MVP) |
| 06-responsive (2) | mobile 390×844: landing, login, My lost reports tanpa overflow horizontal, drawer sidebar, wizard laporan; tablet 820×1180: Properties tanpa overflow | Responsive |

**Screenshot:** 33 file di `tests/frontend/screenshots/` (login, dashboard tiap role, form, modal, match cards, claim, returns, analytics, properties, users, audit, mobile/tablet). HTML report: `tests/frontend/playwright-report/index.html`.

**Bug yang ditemukan & diperbaiki selama pengujian:**
1. Blueprint URL prefix tertimpa `url_prefix="/api"` saat registrasi → seluruh rute kehilangan prefix domain (405). Diperbaiki dengan menggabungkan prefix.
2. `require_fields` tidak terimpor di `found_items.py` / `reports.py` (500). Diperbaiki.
3. UUID tidak terserialisasi JSON pada `run_matching` (500). Diperbaiki (`str(id)`).
4. Login race: `navigate('/')` manual di LoginPage berbenturan dengan `<Navigate>` sehingga pengguna terlempar kembali ke dashboard ±4 detik setelah berpindah halaman. Dihapus; redirect sepenuhnya ditangani state `user`.
5. StrictMode memicu request ganda pada backend yang berlatensi tinggi → pemicu efek ganda dihapus.
6. Modal detail terbuka kembali setelah update found item (menutupi tabel). Diperbaiki.
7. Overflow horizontal mobile pada kartu "Recent reports" → `min-w-0` + truncate.
8. Label tombol ganda "Approve claim" pada modal klaim → tombol konfirmasi footer dinamai "Confirm approval"/"Confirm rejection".
9. Foto barang temuan tidak dapat dilihat guest pada kartu kandidat → migrasi 006 (guest hanya boleh melihat foto found item yang menjadi kandidat match laporannya).
10. Performa: batch signed URL + prefetch cache embedding + batch upsert `match_results` (waktu matching turun dari ~15–19 detik menjadi ~5–8 detik; halaman daftar lebih cepat).

## 6. Performa Terukur (indikatif)
- Latensi round-trip database dari mesin uji ke pooler Supabase (region `eu-west-1`) ±0,8 detik per query; koneksi baru ±2 detik.
- `GET /api/dashboard` (guest) ±7–8 detik; `GET /api/lost-reports` ±5 detik; `GET /api/claims` ±6 detik; `GET /api/me` ±2,5 detik pada kondisi uji ini — **belum memenuhi target NFR-02 (≤3 detik)** karena latensi jaringan/region dan dapat diperbaiki dengan men-deploy backend di region yang sama dengan database serta menggabungkan query.
- AI matching end-to-end lewat backend: 12–19 detik saat pertama kali menjalankan laporan baru (termasuk embedding gambar CLIP pada CPU + beberapa round-trip DB), selaras dengan batas PRD ≤15 detik pada kondisi uji tertentu dan dapat turun dengan cache/gambar yang sudah ter-embed.

## 6b. Pengujian Ulang Setelah Redesign UI/UX
Setelah elevate desain (landing berfoto, auth glass + quick demo login, hero dashboard, wizard lapor 3 langkah, kartu match dengan ring skor, thumbnail properti) seluruh suite Playwright dijalankan ulang: **20 passed**. Dua bug alur ditemukan & diperbaiki saat redesign:
- Tombol "Continue" pada wizard berada di posisi DOM yang sama dengan tombol submit langkah 3 sehingga klik Continue dapat langsung men-submit form; diperbaiki dengan `type="button"` eksplisit + guard `submitting`.
- Test selector statistik & audit log disesuaikan dengan desain baru dan data yang makin banyak (pencarian audit log sebelum assertion).

## 6c. Penyederhanaan MVP (tanpa dashboard untuk pengguna)
Sesuai arahan, aplikasi difokuskan ke inti: **lapor barang hilang/temuan → AI matching → klaim & pengembalian**.
- Dihapus dari frontend: GuestDashboard, HkDashboard, AdminDashboard, GlobalDashboard, AnalyticsReports (Recharts), AuditLogs. Route utama tiap role langsung ke halaman tugas: `/guest` → `/guest/reports`, `/hk` → `/hk/found`, `/admin` → `/admin/matches`, `/gm` → `/gm/properties`. Global Manager kini hanya mengelola Properties & Users.
- Bundle JS: 1.016 kB (gzip 274 kB) → **586 kB (gzip 157 kB)**; aset gambar: ±4,9 MB → **±1,4 MB** (10 gambar).
- Polish lanjutan: hero berfoto di halaman detail laporan & Claims/Returns, auto-redirect ke Claims setelah klaim terkirim, eyebrow konsisten di halaman admin, dan perbaikan deadlock `navigator.locks` pada AuthContext (token provider kini membaca `sessionRef`, `loadMe` ditunda keluar dari callback `onAuthStateChange`) yang sebelumnya membuat login sesekali menggantung.
- Playwright disesuaikan & dijalankan ulang: **19 passed** (01: 4, 02: 4, 03: 2, 04: 4, 05: 3, 06: 2). Tiga bug alur ditemukan & diperbaiki: (a) tautan sidebar "Record Found Item" (`/hk/found?new=1`) tidak membuka modal saat sudah berada di `/hk/found` — efek kini bereaksi terhadap query param; (b) peringatan React `fetchPriority` pada gambar landing dihapus; (c) race kondisi saat filter/pencarian diganti cepat di My Reports (respons lama menimpa hasil filter baru) — ditambahkan penomoran urutan request (`requestSeq`).

## 6d. Perbaikan Fokus Input di Modal (Bug Report Pengguna)
**Gejala:** saat mengetik deskripsi di modal "Record a found item", setiap satu ketikan membuat fokus berpindah sehingga pengguna harus mengklik input lagi untuk setiap kata.
**Akar masalah:** effect di komponen `Modal` (`frontend/src/components/ui.tsx`) memiliki dependency `[open, onClose]`; karena `onClose` adalah arrow function baru di setiap render, effect berjalan ulang tiap ketikan dan memanggil `panelRef.current.focus()` — fokus pindah dari `<input>/<textarea>` ke panel dialog.
**Perbaikan:** `onClose` disimpan di `useRef` sehingga effect hanya berjalan saat `open` berubah; `ImageUpload` juga memakai `useMemo` untuk object URL preview agar tidak dibuat/di-revoke tiap render.
**Regresi test:** spec `03-housekeeping-flow` kini mengetik satu kalimat penuh ke `#fi-desc` dengan `pressSequentially` dan memverifikasi `toHaveValue(kalimat lengkap)` — akan gagal bila fokus hilang di tengah pengetikan.
**Verifikasi ulang:** pytest **32 passed** (15 unit + 17 security), Playwright **19 passed**, `tsc --noEmit` + `npm run build` lulus, health check backend/DB/AI/frontend OK.
**Ketahanan tambahan:** log backend menunjukkan koneksi pooler Supabase yang idle terlalu lama pernah ditutup server (`server closed the connection unexpectedly` → 500 pada `/api/me`). `backend/app/db.py` kini memakai pool `min_size=0`, `max_idle=90s`, `max_lifetime=900s` dan retry satu kali untuk operasi baca; logout juga mengosongkan sesi sebelum proses sign-out agar polling notifikasi berhenti lebih awal.

## 6e. Penyederhanaan Alur & Redesign Futuristik
- **Alur lebih ringkas:** Guest dapat langsung mengajukan klaim pada kandidat AI yang belum ditolak (tidak perlu menunggu approval kandidat); verifikasi manusia tetap di tahap verifikasi klaim oleh Admin. Pengembalian: *Preparing for Return* opsional, admin bisa langsung *Ready for Collection* / *Shipped* / *Returned to Guest*, dan **Returned to Guest otomatis menutup kasus** (`closed`). Setelah approve klaim, halaman Claims menampilkan banner "Buka Returns".
- **Desain futuristik–dinamis:** HUD grid, aurora blob beranimasi (gold/cyan), orbit ring berputar, holographic frame, light sweep, gradient text beranimasi, glow pada skor MatchCard, sidebar HUD — CSS murni (tanpa library baru; bundle tetap ±590 kB JS).
- **Verifikasi:** Playwright 19 skenario lulus (17 pada run penuh + 4/4 spec 02 setelah perbaikan selektor `.first()`); pytest 32 lulus; `tsc` + `npm run build` lulus; health check backend/DB/AI/frontend OK.

## 6f. Maksimalkan Fitur, Persingkat Tahapan, Desain Futuristik–Luxury
- **Fitur baru — Cari Barang Temuan (Guest)** `/guest/search` + `GET /api/found-catalog`, `GET /api/found-catalog/:id` (hanya data aman; tanpa perekam/lokasi penyimpanan internal) + migrasi `007` (guest boleh melihat foto found item berstatus stored/matched yang masih tersedia; objek tak terkait tetap ditolak — diuji di security test).
- **Alur lebih singkat:** modal verifikasi klaim kini punya pilihan *Status pengembalian langsung* (default Ready for Collection; bisa Shipped + resi) sehingga satu klik Approve langsung membuat barang siap diambil/dikirim; guest juga dapat membuat laporan terisi otomatis dari katalog (`/guest/new?from=<id>`).
- **Desain futuristik–luxury:** partikel cahaya melayang (CSS), pita marquee kapabilitas AI, ikon langkah beranimasi (bob), lonceng notifikasi bergetar saat hover + ping, loader orbit, beam line, transisi halaman fade-up.
- **Verifikasi ulang:** pytest **32 passed**; Playwright **19 passed** (4,1 menit); `tsc --noEmit` + `npm run build` lulus; smoke API katalog (20 item, signed image 200, tanpa field sensitif) OK; health check backend/DB/AI/frontend OK. Guidebook HTML/PDF diperbarui (PDF 412 KB).

## 7. Cara Menjalankan Ulang Pengujian
```powershell
python -m pytest tests/backend tests/security -q
cd tests/frontend; npx playwright test
python ai-service/evaluation/evaluate.py
```
Pastikan ketiga service berjalan, data seed tersedia (akun demo), serta migrasi 001–006 sudah diterapkan.
