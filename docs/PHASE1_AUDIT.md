# PHASE 1 — Audit Report (Read-Only)

- **Project:** Marriott International – AI Lost & Found Matching System (Academic Prototype, UAS AI dalam Bisnis)
- **PRD:** `PRD_Marriott_AI_Lost_and_Found_Matching_System_FINAL.pdf` — v2.0, 14 halaman, 22 Desember 2026
- **Audit date:** 22 Desember 2026
- **Project ref:** `kqwlrhbjkahkacncsrvv` (region pooler: `aws-0-eu-west-1`)
- **Mode:** Read-only (`default_transaction_read_only=on`). Tidak ada perubahan database, storage, atau auth yang dilakukan.

---

## 1. Ringkasan Eksekutif

| Area | Kondisi |
|---|---|
| PRD | Lengkap dan terbaca. Menjadi acuan tunggal fitur. |
| Proyek / kode | Belum ada. Folder proyek `C:\Users\ASUS\marriott-ai-lost-found` baru berisi `.env` dan `.gitignore`. |
| Tooling | Python 3.12.10, Node.js v26.15.1, Git 2.56.1, Google Chrome & Edge tersedia. |
| Database | PostgreSQL 17.12 (Supabase). **9 tabel utama sudah ada, seluruhnya RLS-enabled, kosong (0 baris).** |
| Auth | Email provider aktif, `disable_signup=false`, `mailer_autoconfirm=false`, 0 user. |
| Storage | 2 bucket private sudah ada: `lost-item-images`, `found-item-images` (5 MB, jpeg/png/webp), 0 objek. |
| Kesiapan produksi | **Belum.** Ada 1 temuan kritis, 2 temuan tinggi, dan beberapa temuan menengah yang perlu migrasi/perbaikan sebelum fitur dibangun. |

---

## 2. Koneksi & Akses

- Host `db.kqwlrhbjkahkacncsrvv.supabase.co` hanya IPv6 dan tidak dapat diakses dari mesin ini.
- Koneksi berhasil melalui **Session Pooler**: `aws-0-eu-west-1.pooler.supabase.com:5432`, user `postgres.kqwlrhbjkahkacncsrvv`, database `postgres`.
- REST API (`https://kqwlrhbjkahkacncsrvv.supabase.co/rest/v1/`) merespons; dengan publishable key (`sb_publishable_...`) role `anon` ditolak `42501 permission denied` untuk semua tabel public — berarti schema public terekspos tetapi anon tidak punya hak akses.
- Kredensial tersimpan lokal di `.env` (gitignored). **Service role / secret key belum tersedia.**

---

## 3. Skema Database (9 tabel, semua RLS = ON)

PostgreSQL 17.12, extensions: `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`, `plpgsql`.

### 3.1 Tabel & kolom

**properties** (0 baris)
`id` uuid PK default `gen_random_uuid()`, `property_name` varchar(255) NN, `property_code` varchar(50) NN UNIQUE, `country` varchar(100) NN, `city` varchar(100) NN, `address` text, `timezone` varchar(100), `created_at` timestamptz default `now()`.

**profiles** (0 baris)
`id` uuid PK → `auth.users(id)` ON DELETE CASCADE, `full_name` varchar(255) NN default `''`, `email` varchar(255), `phone` varchar(50), `role` `user_role` NN default `guest`, `property_id` uuid → `properties(id)` ON DELETE SET NULL, `created_at`, `updated_at` timestamptz.

**lost_reports** (0 baris)
`id` uuid PK, `report_code` varchar(50) NN UNIQUE, `guest_id` uuid NN → `profiles(id)`, `property_id` uuid NN → `properties(id)`, `item_name` varchar(255) NN, `category` varchar(100) NN, `description` text NN, `color` varchar(100), `brand` varchar(100), `lost_date` date NN, `lost_location` varchar(255), `image_url` text (nullable), `contact_information` jsonb, `status` `lost_report_status` NN default `submitted`, `created_at`, `updated_at`.

**found_items** (0 baris)
`id` uuid PK, `item_code` varchar(50) NN UNIQUE, `recorded_by` uuid NN → `profiles(id)`, `property_id` uuid NN → `properties(id)`, `item_name` varchar(255) NN, `category` varchar(100) NN, `description` text NN, `color` varchar(100), `brand` varchar(100), `found_date` date NN, `found_location` varchar(255), `storage_location` varchar(255), `image_url` text NN, `status` `found_item_status` NN default `stored`, `created_at`, `updated_at`.

**match_results** (0 baris)
`id` uuid PK, `lost_report_id` uuid NN → `lost_reports(id)` ON DELETE CASCADE, `found_item_id` uuid NN → `found_items(id)` ON DELETE CASCADE, `visual_similarity` numeric NULL CHECK 0–100, `text_similarity` numeric NULL CHECK 0–100, `combined_similarity` numeric NULL CHECK 0–100, `match_level` `match_level` NN, `review_status` `match_review_status` NN default `pending`, `reviewed_by` uuid → `profiles(id)`, `reviewed_at` timestamptz, `created_at` timestamptz default `now()`.
UNIQUE `(lost_report_id, found_item_id)`.

**claims** (0 baris)
`id` uuid PK, `lost_report_id` uuid NN → `lost_reports(id)`, `found_item_id` uuid NN → `found_items(id)`, `guest_id` uuid NN → `profiles(id)`, `verification_details` text NULL, `status` `claim_status` NN default `pending`, `reviewed_by` uuid → `profiles(id)`, `review_notes` text, `reviewed_at` timestamptz, `created_at`, `updated_at`.

**return_records** (0 baris)
`id` uuid PK, `claim_id` uuid NN → `claims(id)` ON DELETE CASCADE, `return_method` `return_method` NN, `return_status` `return_status` NN default `pending_verification`, `tracking_number` varchar(255), `notes` text, `processed_by` uuid → `profiles(id)`, `returned_at` timestamptz, `created_at`, `updated_at`.

**notifications** (0 baris)
`id` uuid PK, `user_id` uuid NN → `profiles(id)` ON DELETE CASCADE, `title` varchar(255) NN, `message` text NN, `notification_type` varchar(100), `related_report_id` uuid → `lost_reports(id)` ON DELETE SET NULL, `is_read` bool default `false`, `created_at` timestamptz default `now()`.

**audit_logs** (0 baris)
`id` uuid PK, `user_id` uuid → `profiles(id)` ON DELETE SET NULL, `action` varchar(100) NN, `table_name` varchar(100) NN, `record_id` uuid, `details` jsonb, `created_at` timestamptz default `now()`.

### 3.2 Enum

| Enum | Nilai |
|---|---|
| `user_role` | guest, housekeeping, admin, global_manager |
| `lost_report_status` | submitted, matching, match_found, claim_pending, resolved, closed |
| `found_item_status` | stored, matched, claim_pending, approved, returned, unclaimed |
| `match_level` | high, medium, low |
| `match_review_status` | pending, approved, rejected |
| `claim_status` | pending, approved, rejected |
| `return_method` | pickup, shipping |
| `return_status` | pending_verification, claim_approved, claim_rejected, preparing_for_return, ready_for_collection, shipped, returned_to_guest, closed |

### 3.3 Trigger, fungsi, sequence

- `on_auth_user_created` (AFTER INSERT `auth.users`) → `handle_new_user()` (SECURITY DEFINER, `search_path=''`): membuat baris `profiles` dengan `role='guest'` **selalu** (metadata tidak bisa dipakai menaikkan role). Baik.
- `trigger_lost_report_code` → `generate_lost_report_code()`: `LST-<YYYY>-<seq 4 digit>` dari `lost_report_code_seq` bila `report_code` kosong.
- `trigger_found_item_code` → `generate_found_item_code()`: `FND-<YYYY>-<seq 4 digit>` dari `found_item_code_seq` bila `item_code` kosong.
- `update_*_timestamp` pada profiles, lost_reports, found_items, claims, return_records → `update_updated_at()`.
- Helper RLS (SECURITY DEFINER, `search_path=''`): `current_user_role()`, `current_user_property()`, `is_global_manager()`, `is_property_staff(uuid)`.
- Sequence `lost_report_code_seq`, `found_item_code_seq` ada (belum pernah dipakai).

### 3.4 Index

PK semua tabel; UNIQUE: `properties.property_code`, `lost_reports.report_code`, `found_items.item_code`, `match_results(lost_report_id, found_item_id)`. Index tambahan: `idx_lost_reports_guest/property/status`, `idx_found_items_category/property/status`, `idx_match_results_lost/found/score(combined_similarity DESC)`, `idx_claims_guest/status`, `idx_notifications_user/user_is_read`, `idx_profiles_property/role`, `idx_audit_logs_created`. Tidak ada index pada kolom tanggal laporan (`created_at`, `lost_date`, `found_date`) — dapat dipertimbangkan untuk analytics.

---

## 4. RLS & Hak Akses

### 4.1 Ringkasan policy per tabel

| Tabel | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| properties | semua authenticated | global_manager | global_manager | global_manager |
| profiles | milik sendiri; GM; staf properti untuk profil housekeeping/admin di properti yang sama | (tidak ada; via trigger auth) | pemilik baris sendiri; GM | – |
| lost_reports | guest pemilik; property staff; GM | guest pemilik (role guest) | admin properti / GM | – |
| found_items | property staff / GM | housekeeping/admin di properti sendiri (`recorded_by=auth.uid()`) | property staff / GM | – |
| match_results | guest pemilik laporan; property staff; GM | property staff terkait / GM | admin properti laporan / GM | – |
| claims | guest pemilik; property staff (via found item); GM | guest pemilik laporan | admin properti / GM | – |
| return_records | guest pemilik klaim; property staff; GM | admin properti / GM (`processed_by=auth.uid()`) | admin properti / GM | – |
| notifications | milik sendiri | – (backend) | milik sendiri | – |
| audit_logs | GM | – (backend) | – | – |

### 4.2 Storage

Bucket: `lost-item-images` & `found-item-images` — **private**, limit 5 MB, MIME `image/jpeg`, `image/png`, `image/webp`.

Policy `storage.objects` (role authenticated):
- `lost-item-images` INSERT: folder pertama = `auth.uid()` dan role = guest.
- `lost-item-images` SELECT: folder pertama = `auth.uid()` **atau** `is_global_manager()` **atau** `is_property_staff((folder pertama)::uuid)` ← **bug** (lihat F-03).
- `lost-item-images` DELETE: pemilik folder.
- `found-item-images` INSERT: role housekeeping/admin, folder[1] = `current_user_property()`, folder[2] = `auth.uid()`.
- `found-item-images` SELECT: GM atau `is_property_staff(folder[1]::uuid)`.
- `found-item-images` DELETE: property staff sesuai folder[1].
- Tidak ada policy UPDATE untuk kedua bucket.

---

## 5. Temuan (Findings)

| ID | Severity | Temuan | Dampak | Rekomendasi |
|---|---|---|---|---|
| **F-01** | **CRITICAL** | Policy `profiles` "Users can update their own profile" mengizinkan user mengubah **semua kolom** barisnya sendiri, termasuk `role` dan `property_id`. | Guest dapat menaikkan diri menjadi `global_manager`/`admin` lewat Data API. Melanggar FR-01, §7.5, §15. | Migration: trigger guard BEFORE UPDATE pada `profiles` yang menolak perubahan `role`/`property_id` (dan sebaiknya `email`) kecuali oleh `is_global_manager()` atau koneksi backend (`postgres`/`service_role`). Alternatif: column-level privileges. |
| **F-02** | **HIGH** | Role `authenticated` (dan `service_role`) hanya punya `REFERENCES, TRIGGER, TRUNCATE` pada 9 tabel public — **tidak ada SELECT/INSERT/UPDATE/DELETE**. `anon` justru punya `TRUNCATE`. Default privileges `postgres` di schema public hanya `Dxtm`. | Semua Data API query dari user yang sudah login akan gagal `42501 permission denied`; seluruh policy RLS tidak berfungsi. Backend via service role/REST juga tidak bisa menulis. | Migration: `REVOKE ALL` dari `anon`; `GRANT SELECT, INSERT, UPDATE, DELETE` ke `authenticated` (RLS tetap membatasi); `GRANT ALL` ke `service_role`; pertimbangkan `GRANT USAGE` sequence. Jika arsitektur memilih semua akses lewat backend `postgres`, grant ini tetap diperlukan untuk menguji RLS via JWT. |
| **F-03** | **HIGH** | Policy SELECT `lost-item-images` menganggap folder pertama sebagai UUID properti, padahal policy INSERT menyimpan foto di folder `auth.uid()` (UUID guest). `is_property_staff(guest_uid)` selalu false. | Admin/housekeeping tidak dapat melihat foto laporan kehilangan milik tamu melalui user JWT; hanya GM/pemilik yang bisa. PRD §7.4 secara eksplisit melarang menyamakan UUID pengguna dengan UUID properti. | Pilih konvensi path yang benar, mis. `lost-item-images/<guest_uid>/<property_id>/<file>` dan policy SELECT memeriksa `is_property_staff(folder[2]::uuid)`; atau semua akses gambar melalui signed URL dari backend terotorisasi. Migration policy diperlukan. |
| **F-04** | MEDIUM | INSERT `claims` hanya memeriksa `guest_id = auth.uid()` dan laporan milik guest; tidak memeriksa bahwa `found_item_id` adalah kandidat match sah. Tidak ada constraint anti-duplikat klaim. | Guest bisa mengajukan klaim untuk found item sembarang (jika tahu UUID) dan membuat klaim ganda. | Enforce di backend: klaim hanya untuk `found_item_id` yang punya `match_results` untuk laporan tsb, status laporan valid, dan belum ada klaim aktif; pertimbangkan trigger/unique partial index. |
| **F-05** | MEDIUM | `return_records.claim_id` tidak UNIQUE; tidak ada policy DELETE (baik). | Memungkinkan >1 record pengembalian per klaim. | Backend: 1 return record aktif per klaim (atau `UNIQUE(claim_id)` jika disetujui). |
| **F-06** | LOW | Tidak ada policy UPDATE pada `storage.objects` untuk kedua bucket. | Gambar tidak bisa diganti tanpa delete + upload ulang. | Konvensi: nama file unik per upload; atau upload via backend (service role) yang memvalidasi kepemilikan. |
| **F-07** | LOW | Tidak ada policy INSERT untuk `notifications` dan `audit_logs`; tidak ada trigger audit otomatis. | By design: penulisan harus melalui backend tepercaya (PRD §7.5). | Pastikan backend memakai koneksi `postgres`/service role untuk menulis notifikasi & audit log. |
| **F-08** | INFO | Database kosong: 0 properti, 0 user, 0 objek storage. `mailer_autoconfirm=false` dan hanya provider email. | Tidak ada data untuk didemokan; akun uji tidak bisa langsung login setelah signup tanpa konfirmasi email. | Siapkan seed data (properti, akun 4 role via Auth Admin API dengan secret key, contoh laporan/barang/foto) setelah disetujui. |
| **F-09** | LOW | Fungsi helper `public.*` dapat dieksekusi PUBLIC (default). | Trigger function tidak bisa dipanggil langsung; helper hanya membaca; risiko rendah. | Hardening opsional: `REVOKE EXECUTE ... FROM PUBLIC`, grant ke `authenticated`/`service_role` saja. |
| **F-10** | INFO | Policy INSERT `match_results` mengizinkan housekeeping (property staff) menulis match; UPDATE `found_items` mengizinkan staf mengubah `property_id` selama tetap properti yang sama. | Tidak berbahaya selama backend yang menjadi penulis utama. | Backend menjadi satu-satunya penulis match_results/notifikasi/audit; UI mengikuti kewenangan. |

---

## 6. Kesesuaian dengan PRD

| Requirement | Status skema saat ini |
|---|---|
| FR-01 Auth & role di `profiles`, role tidak bisa diubah sendiri | ⚠️ Struktur ada, register trigger aman, **tapi F-01 membatalkan proteksi** |
| FR-02 Lost report + kode `LST-YYYY-NNNN` + contact_information | ✅ Skema & trigger siap |
| FR-03 Found item + kode `FND-YYYY-NNNN` + storage_location | ✅ Skema & trigger siap |
| FR-04/05/06 Hasil AI (visual, teks, gabungan, level, review) | ✅ Kolom `match_results` sesuai (nama `*_similarity`); bobot & threshold di aplikasi |
| FR-07 Cross-property | ✅ Tidak ada batasan properti pada `match_results`; policy SELECT per laporan/barang |
| FR-08 Klaim + reviewer + catatan + waktu | ✅ Struktur siap; ⚠️ F-04 |
| FR-09 Return tracking (metode, status, tracking, catatan) | ✅ Enum sesuai PRD; ⚠️ F-05 |
| FR-10 Notifikasi in-app | ✅ Tabel siap, tanpa policy INSERT (by design) |
| FR-11/12 Analytics & laporan | ✅ Data tersedia; tambah index tanggal saat optimasi |
| §7.4 Storage private + validasi | ✅ Bucket sesuai; ⚠️ F-03, F-06 |
| §7.5 RLS semua tabel | ✅ RLS aktif semua tabel; ⚠️ F-01/F-02 harus diperbaiki agar benar-benar bekerja |

---

## 7. Rencana Migrasi (MENUNGGU PERSETUJUAN — belum dijalankan)

Semua perubahan akan dibuat sebagai file SQL di `supabase/migrations/` dan bersifat aditif (tanpa menghapus data; saat ini semua tabel kosong).

1. **`001_fix_grants.sql`** (F-02, F-09)
   - `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;`
   - `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;`
   - `GRANT ALL ON ALL TABLES/SEQUENCES IN SCHEMA public TO service_role;`
   - `ALTER DEFAULT PRIVILEGES ...` untuk objek baru.
2. **`002_protect_profile_columns.sql`** (F-01)
   - Fungsi trigger `guard_profile_privileges()` + trigger BEFORE UPDATE pada `profiles`: tolak perubahan `role`, `property_id`, `email` bila bukan GM dan bukan koneksi backend.
3. **`003_fix_lost_image_storage_policy.sql`** (F-03)
   - Tetapkan konvensi path `lost-item-images/<guest_uid>/<property_id>/<filename>`; policy INSERT memeriksa folder[1]=auth.uid(); policy SELECT mengizinkan pemilik, GM, atau `is_property_staff(folder[2]::uuid)`. Alternatif yang lebih sederhana: akses gambar sepenuhnya melalui signed URL backend; policy disesuaikan.
4. **`004_indexes_analytics.sql`** (opsional, Fase 9)
   - Index `created_at` pada lost_reports/found_items/claims untuk tren bulanan dan filter tanggal.
5. **Aturan bisnis tambahan (F-04/F-05)** — ditegakkan di backend Flask; bila diperlukan, tambah constraint via migrasi terpisah.

**Tidak akan ada** `DROP`, `DELETE`, `TRUNCATE`, atau perubahan struktur yang merusak. Setiap migrasi akan diuji di database lalu hasilnya dilaporkan.

---

## 8. Rencana Seed Data Demo (setelah migrasi & persetujuan)

- **properties:** beberapa properti fiktif/realistis lintas negara (mis. Bali, Jakarta, Singapore, Tokyo, Sydney, London) dengan kode unik.
- **Akun uji (via Supabase Auth Admin API):** `guest@demo...`, `housekeeping@...`, `admin@...`, `manager@...` dengan password kuat; profil di-assign role & property lewat koneksi backend (GM/seed).
- **Data demo:** laporan kehilangan + foto, barang temuan + foto, hasil matching, klaim, pengembalian, notifikasi — untuk mengisi dashboard analytics, bukan hardcode di frontend.
- Seluruh data dummy dihasilkan sekali melalui skrip `backend/scripts/seed_demo.py` (idempotent) sehingga angka dashboard tetap berasal dari database.

---

## 9. Arsitektur yang Diusulkan

```
React (Vite + TS + Tailwind)  ──login/session──►  Supabase Auth (GoTrue)
        │  REST (Bearer access_token)
        ▼
Flask API (Python)  ──validasi JWT ke Supabase Auth, otorisasi role+property──►  PostgreSQL (Supabase pooler, role postgres)
        │                                                                          ▲
        ├── Supabase Storage (private buckets, upload/signed URL)
        └── AI Service (Python): CLIP + multilingual Sentence Transformers + cosine similarity
```

- Frontend **tidak** mengakses tabel Supabase langsung untuk data bisnis — semua melalui Flask API (otorisasi server-side). Publishable key hanya untuk Supabase Auth di frontend.
- Backend memakai koneksi database langsung (pooler) untuk operasi tepercaya dan tetap menghormati aturan akses; policy RLS diuji terpisah dengan JWT tiap role.
- Service role / secret key hanya di `.env` backend.

---

## 10. Yang Masih Dibutuhkan

1. **`SUPABASE_SERVICE_ROLE_KEY`** (`sb_secret_...`, Project Settings → API Keys) diisi di `.env` — diperlukan untuk Auth Admin API (membuat akun uji), Storage admin, dan seed.
2. **Persetujuan** untuk menjalankan migrasi 001–003 (dan opsi 004).
3. **Persetujuan** arsitektur: semua data via Flask API (direkomendasikan) atau frontend juga query Supabase langsung.
4. Konfirmasi daftar properti & akun demo yang diinginkan (atau saya tentukan default).
