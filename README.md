# Marriott International – AI Lost & Found Matching System

> **Academic prototype** untuk UAS AI dalam Bisnis. Dikembangkan secara independen dan **bukan** sistem resmi Marriott International. Seluruh data properti, pengguna, laporan, dan barang adalah data simulasi.

Aplikasi web untuk mengelola barang hilang & ditemukan lintas properti dengan AI matching (foto + deskripsi multibahasa), verifikasi klaim oleh petugas, pelacakan pengembalian, dan notifikasi in-app. Mengacu pada **PRD FINAL v2.0** dengan penyederhanaan MVP (tanpa dashboard/analitik di area pengguna).

**Live (Vercel):** https://marriott-ai-lost-found.vercel.app · **API:** https://marriott-ai-lost-found-api.vercel.app/api/health · **AI Service:** https://marriott-ai-service.vercel.app/health

Repository GitHub: **https://github.com/marriott-ai-lost-found/marriott-ai-lost-found**

Antarmuka mengikuti bahasa desain situs resmi Marriott.com: kanvas putih, tinta near-black `#1C1C1C`, aksen coral Bonvoy `#FF8D6B` sebatas dekorasi, tipografi sans Inter/Helvetica, tombol pil 52px, kartu radius 16px, hairline border, dan foto destinasi dengan scrim gelap.

---

## 0. Luaran UAS AI dalam Bisnis (sesuai Soal UAS)

| # | Luaran wajib | File / lokasi |
|---|---|---|
| 1 | **Laporan proyek PDF 15 halaman** (di luar cover & lampiran: 5 halaman laporan + 10 halaman screenshot & penjelasan) | `docs/LAPORAN_UAS.pdf` (20 hal: cover + 15 + Lampiran A log coding agent, B tabel pengujian & evaluasi AI, C daftar pustaka). Sumber: `docs/LAPORAN_UAS.html`, generator `docs/build_laporan.py` + `docs/build_laporan_pdf.mjs`, screenshot di `docs/laporan-assets/` |
| 2 | **Source code di repository Git** (riwayat commit proses) | Publik: https://github.com/marriott-ai-lost-found/marriott-ai-lost-found (branch `main`, 18 commit bertahap; `.env` tidak ikut ter-commit) |
| 3 | **Aplikasi bisa diakses** (link deploy atau petunjuk instalasi lokal) | **Live:** https://marriott-ai-lost-found.vercel.app (frontend + backend API + AI Matching Service di Vercel, database & auth Supabase). AI service ringan berbasis **ONNX INT8** (model CLIP vision + multilingual MiniLM, total ±213 MB) berjalan sebagai Vercel Function; kode di `ai-service-onnx/`. Petunjuk instalasi lokal ada di README §5; panduan deploy di `docs/DEPLOYMENT.md` |
| 4 | **Log coding agent** (prompt penting, hasil, perbaikan) | `docs/AGENT_CODING_LOG.md` (juga diringkas di Lampiran A laporan) |
| 5 | **Slide presentasi PDF** | `docs/SLIDES_PRESENTASI.pdf` (13 slide 16:9) — sumber `docs/build_slides.py` + `docs/build_slides_pdf.mjs` |
| + | Guidebook pengguna (bonus) | `docs/GUIDEBOOK.pdf` (11 halaman: Guest, Housekeeping, Admin, Global Manager) |

### Repository GitHub (luaran #2)
Source code tersedia publik di **https://github.com/marriott-ai-lost-found/marriott-ai-lost-found** (branch `main`, 18 commit bertahap). Untuk memperbarui setelah perubahan lokal:
```powershell
cd C:\Users\ASUS\marriott-ai-lost-found
git add -A
git commit -m "deskripsi perubahan"
git push
```
> `.env`, `seed_assets/`, `node_modules/`, `dist/` sudah di-.gitignore. Jangan pernah meng-commit `.env` (berisi password DB). Jika tidak sengaja ter-commit, segera reset password database di Supabase.

### Deploy Online (Vercel)
Aplikasi sudah di-deploy penuh ke Vercel (akun `santiniputri26-4860`), tiga project terpisah dari repo yang sama:
- **Frontend** `marriott-ai-lost-found` → https://marriott-ai-lost-found.vercel.app (`frontend/vercel.json`, SPA rewrites; env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=https://marriott-ai-lost-found-api.vercel.app/api`).
- **Backend API** `marriott-ai-lost-found-api` → https://marriott-ai-lost-found-api.vercel.app (Flask sebagai Vercel Function di `backend/index.py` + `vercel.json`, region `fra1` dekat pooler Supabase, `maxDuration` 120 dtk; env: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGINS`, `AI_SERVICE_URL=https://marriott-ai-service.vercel.app`, `AI_TIMEOUT=50`).
- **AI Matching Service** `marriott-ai-service` → https://marriott-ai-service.vercel.app (Flask + ONNX Runtime, `ai-service-onnx/index.py` + `vercel.json`, region `fra1`; model INT8 ±213 MB di `ai-service-onnx/models/` yang tidak di-commit; project memakai `VERCEL_SUPPORT_LARGE_FUNCTIONS=1`).

Redeploy manual dari folder masing-masing:
```powershell
cd backend;  vercel deploy --prod
cd ..\frontend; vercel deploy --prod
# AI service (model ONNX harus sudah dibangun lokal, lihat ai-service-onnx/README.md):
cd ..\ai-service-onnx; python build_models.py; vercel deploy --prod --archive=tgz
```
**Catatan AI Matching di Vercel:** model PyTorch asli (±1 GB) tidak muat di serverless, sehingga `ai-service-onnx/` mengekspor CLIP vision + MiniLM ke ONNX lalu mengkuantisasinya ke INT8 (CLIP 96 MB, MiniLM 118 MB). Inferensi berjalan di CPU Vercel; request pertama setelah idle melakukan cold start (muat sesi ONNX ±2 dtk). Evaluasi model ONNX: Precision@5 0,16 · Recall@5 1,00 · Top-1 1,00 · FMR@high 0% · FMR@medium 0% (lihat `ai-service-onnx/evaluate_onnx.py`). Foto besar (> 3,6 MB) dikompres otomatis di browser (`frontend/src/lib/image.ts`) agar tidak melewati batas body request Vercel 4,5 MB. Detail lengkap di `docs/DEPLOYMENT.md`.

## 0. Fitur Baru (Persingkat Tahapan & Maksimalkan MVP)

- **Alur tamu tanpa akun (alur utama)**: pengunjung yang membuka `/` langsung melihat **navbar publik** (Beranda · Lapor Barang · Cari Barang Temuan · Lacak Laporan) dan **bar utama** (tab *Cari Barang Temuan* / *Lacak Laporan*) tanpa login atau Supabase Auth. Rute publik: `/report` (wizard lapor tanpa akun), `/found` (katalog barang temuan publik), `/track` (lacak dengan kode laporan + email/telepon), `/track/:token` (status laporan, kandidat AI, ajukan klaim, status pengembalian). Laporan tamu tanpa akun disimpan atas nama profil tamu internal (env backend `GUEST_EMAIL`/`GUEST_PASSWORD`) + token pelacakan acak (`tracking_token`, migrasi `008_public_guest_reporting.sql`). Halaman `/login` hanya untuk staf hotel dan area kerja staf terpisah di `/admin/*` (serta `/hk/*`, `/gm/*`).
- **Cari Barang Temuan (Guest)** — `/guest/search`: katalog barang temuan yang masih tersedia (`stored`/`matched`) dari seluruh properti, dengan pencarian teks & filter kategori. Tombol **"Ini barang saya — buat laporan"** membuka wizard lapor yang **terisi otomatis** dari data barang temuan tersebut; AI lalu mencocokkan dan petugas memverifikasi klaim. Endpoint: `GET /api/found-catalog`, `GET /api/found-catalog/:id` (tanpa data pribadi/lokasi penyimpanan internal). Migrasi `007` membuka foto barang temuan tersedia untuk guest yang login.
- **Satu langkah lebih singkat untuk Admin**: di modal verifikasi klaim, setelah memilih Approve admin dapat langsung menetapkan status pengembalian — **Ready for Collection (default)**, **Shipped (+ resi)**, **Preparing**, atau Claim Approved — sehingga barang bisa langsung siap diambil/dikirim tanpa langkah tambahan di halaman Returns. Tersedia **Quick fill** catatan verifikasi.
- **Klaim lebih cepat**: guest bisa klaim kandidat yang belum ditolak; tombol klaim muncul langsung di kartu kandidat; setelah klaim otomatis diarahkan ke Claims & Returns.
- **Desain mengikuti situs resmi Marriott.com**: kanvas putih dengan tinta near-black, aksen coral Bonvoy sebatas dekorasi (overline, ikon kecil, progress), tipografi sans Inter/Helvetica, tombol pil, kartu radius 16px dengan hairline border tanpa bayangan berat, foto destinasi dengan scrim gelap, dan header/navigasi horizontal bersih. Detail token ada di `frontend/tailwind.config.js` dan `frontend/src/index.css`.
- **Lapisan luxury–futuristic & motion**: sheen bergerak di tombol pil, hero sinematik (Ken Burns + aurora coral/champagne tipis + kartu AI match kaca mengambang dengan ring skor animasi), marquee pengumuman & merek, garis progres scroll, reveal halus saat scroll, underline navigasi animasi, kartu properti/temuan dengan zoom + light sweep, band keanggotaan gelap dengan glow lembut. Semua animasi CSS/IntersectionObserver ringan dan menghormati `prefers-reduced-motion`.

## 0a. Fokus MVP (Sederhana & Ringan)

Aplikasi ini sengaja dibuat **sempit tetapi tuntas** untuk kebutuhan inti: **melaporkan barang hilang/temuan dan mencarinya kembali lewat AI matching**. Tidak ada dashboard statistik, grafik, atau analitik di area pengguna.

| Role | Halaman | Tugas inti |
|---|---|---|
| **Tamu / pengunjung (tanpa akun)** | `/`, `/report`, `/found`, `/track`, `/track/:token` | Lapor barang hilang, cari katalog barang temuan, lacak status, ajukan klaim — tanpa login |
| **Guest (akun lama, opsional)** | `/guest/reports` (My lost reports) | Tetap didukung untuk kompatibilitas: lapor, lihat kandidat AI, klaim, lacak |
| **Housekeeping** | `/hk/found` (Found items) | Catat barang temuan + foto, perbarui lokasi & status penyimpanan |
| **Admin** | `/admin/matches` (AI matching results) | Setujui/tolak kandidat, verifikasi klaim, proses pengembalian, kelola barang temuan & laporan |
| **Global Manager** | `/gm/properties` | Kelola properti & penugasan role staf (tanpa dashboard) |

Menu sidebar per role hanya memuat tugas di atas + Notifications. Halaman dashboard/analytics/audit yang lama sudah dihapus dari frontend (backend tetap menyimpan endpoint-nya, tidak dipakai UI).

**Ringan:** bundle JS turun dari ±1.016 kB (gzip 274 kB) menjadi ±586 kB (gzip 157 kB) dengan menghapus Recharts & halaman dashboard; total aset foto turun dari ±4,9 MB menjadi ±1,4 MB (10 gambar di-resize & dikompres); `recharts` dihapus dari dependensi.

## 0b. Tampilan & Alur Pengguna

- **Landing page publik ringan** (`/`) dengan hero foto resort, preview kartu AI match ilustratif, alur inti 3 langkah (Lapor → Dicocokkan AI → Verifikasi & kembali), dan showcase 6 properti (foto Bali, Jakarta, Singapore, Tokyo, Sydney, London).
- **Auth bergaya Marriott**: halaman masuk putih bersih dengan panel foto resort di kiri (scrim gelap + tipografi tegas), form di kanan, dan **quick demo login** satu klik untuk Global Manager / Property Admin / Housekeeping / Guest.
- **Konsisten di area kerja**: header putih dengan logo dan navigasi horizontal (active state garis bawah), kartu AI match & katalog barang temuan mengikuti pola kartu properti Marriott (foto, label, hairline border), modal radius 16px tanpa efek dekoratif berlebihan — ringan dan fokus.
- **Halaman tugas tiap role** memakai hero banner berfoto yang ringkas (tanpa dashboard): Guest di My lost reports, Housekeeping di Found items, Admin di AI matching results, Global Manager di Property management. Thumbnail foto properti dan animasi halus (float, fade-up) tetap dipertahankan.
- **Wizard lapor barang hilang 3 langkah** (Item details → Where & when → Photo & contact) dengan indikator progres, validasi per langkah, live summary, dan penjelasan pipeline AI. Klik "Continue" tidak lagi memicu submit dini (bug tombol berganti fungsi di posisi yang sama sudah diperbaiki).
- **Halaman detail laporan** memakai hero berfoto dari foto barang (atau foto suite), ringkasan status, aksi Run/Re-run AI matching, kartu kandidat, ringkasan barang, timeline, dan modal klaim. Setelah klaim berhasil, tamu otomatis diarahkan ke **Claims & returns** agar statusnya langsung terlihat.
- **Kartu AI match** menampilkan foto barang temuan (guest hanya melihat foto kandidat match laporannya), ring skor gabungan, bar skor visual/teks, dan aksi klaim/review.
- Aset foto: `frontend/public/images/` (Unsplash, untuk demo akademik) — dapat diunduh ulang dengan `python frontend/scripts/fetch_images.py`. Jika gambar tidak tersedia, komponen jatuh ke gradien navy–gold.

## 1. Fitur Utama

| Role | Fitur |
|---|---|
| **Guest** | Registrasi & login (Supabase Auth), lapor barang hilang + unggah foto, melihat laporan sendiri & status, menjalankan AI matching, melihat kandidat, mengajukan klaim untuk kandidat yang disetujui petugas, melacak pengembalian, notifikasi |
| **Housekeeping** | Login, dashboard properti, mencatat barang temuan + foto + lokasi penyimpanan, memperbarui lokasi & status penyimpanan (`stored`/`unclaimed`), daftar & pencarian barang temuan |
| **Admin (Lost & Found Admin)** | Dashboard properti, laporan kehilangan properti, menjalankan/meninjau AI matching (approve/reject), verifikasi klaim (approve/reject + metode pengembalian), memproses pengembalian bertahap, mengelola barang temuan, notifikasi |
| **Global Manager** | Dashboard global lintas properti, Reports & Analytics (filter tanggal/negara/properti, tren bulanan, per negara, per properti, performa AI, ekspor CSV), manajemen properti (CRUD), manajemen pengguna & role/properti, audit logs |

**Alur utama (ringkas):** `Lapor (Guest/Housekeeping) → AI Matching otomatis → Guest klaim langsung pada kandidat yang belum ditolak → Admin verifikasi klaim → Return Processing (Preparing opsional → Ready for Collection / Shipped) → Returned to Guest (otomatis Closed)`. Jika klaim/kandidat ditolak, tamu tetap bisa mengklaim kandidat lain.

**AI Matching**
- Image: **CLIP** `openai/clip-vit-base-patch32` (embedding visual).
- Text: **multilingual Sentence Transformers** `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`.
- Cosine similarity → skor 0–100.
- `Combined Score = 0.6 × Visual + 0.4 × Text` (bobot & ambang dapat dikonfigurasi via `.env` atau payload API).
- Kategori: **High ≥ 85**, **Medium 65–84.99**, **Low < 65**.
- Cross-property: laporan di Bali dapat cocok dengan barang temuan di Jakarta, Singapore, Tokyo, dst.
- AI hanya memberi rekomendasi; **keputusan tetap oleh Admin** (human-in-the-loop).

---

## 2. Teknologi

| Layer | Teknologi |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 3, Lucide Icons, React Router, `@supabase/supabase-js` |
| Backend | Python 3.12, Flask 3, psycopg 3 (connection pool), Pillow, Werkzeug |
| Database | Supabase PostgreSQL 17 (pooler session mode) |
| Auth | Supabase Auth (email/password, JWT) |
| Storage | Supabase Storage private buckets: `lost-item-images`, `found-item-images` |
| AI Service | Python Flask, PyTorch (CPU), Hugging Face Transformers (CLIP), Sentence Transformers |
| Testing | Playwright (Chrome, E2E + screenshot + console/network check), pytest (unit + RLS security) |

---

## 3. Arsitektur

```
┌────────────────────────────┐   login / session (JWT)   ┌──────────────────────┐
│ React SPA (Vite + TS)      │ ────────────────────────► │ Supabase Auth        │
│ localhost:5173             │                           └──────────────────────┘
│  • AuthContext (session)   │
│  • api.ts  ── Bearer JWT ──┼──────────────┐
└────────────────────────────┘              ▼
                                ┌──────────────────────────────┐   SQL (pooler)   ┌─────────────────────────┐
                                │ Flask REST API  :5000        │ ───────────────► │ Supabase PostgreSQL 17  │
                                │ • verifikasi JWT ke Auth     │                  │ 9 tabel + RLS + audit   │
                                │ • otorisasi role + properti  │                  └─────────────────────────┘
                                │ • storage upload/signed URL  │   JWT user       ┌─────────────────────────┐
                                │ • notifikasi & audit log     │ ───────────────► │ Supabase Storage        │
                                └──────────────┬───────────────┘                  │ private buckets         │
                                               │ HTTP                             └─────────────────────────┘
                                               ▼
                                ┌──────────────────────────────┐
                                │ AI Matching Service  :8001   │
                                │ CLIP + multilingual MiniLM   │
                                │ cosine + weighted score      │
                                └──────────────────────────────┘
```

- Frontend **tidak** mengakses tabel bisnis langsung; semua data melalui Flask API (otorisasi server-side). Publishable key hanya untuk Supabase Auth.
- Backend memakai koneksi langsung sebagai role `postgres` (tepercaya) untuk operasi bisnis; policy RLS tetap menjadi pertahanan berlapis dan diuji langsung memakai JWT tiap role (`tests/security`).
- Upload gambar & pembuatan signed URL dilakukan backend memakai JWT user sehingga Storage RLS tetap berlaku.
- Embedding AI di-cache di tabel `public.item_embeddings` (hanya backend) sehingga matching berulang cepat.

---

## 4. Struktur Proyek

```
marriott-ai-lost-found/
├── frontend/                 # React + TS + Tailwind SPA
│   ├── src/{components,context,lib,pages,types}
│   └── .env.example
├── backend/
│   ├── app/{routes,services,middleware,utils}
│   ├── scripts/seed_demo.py
│   ├── run.py
│   └── requirements.txt
├── ai-service/               # versi lokal (PyTorch)
│   ├── app.py
│   ├── models/registry.py
│   ├── matching/engine.py
│   ├── evaluation/{dataset.json,evaluate.py,evaluation_results.json}
│   └── requirements.txt
├── ai-service-onnx/          # versi ringan untuk Vercel (ONNX INT8, tanpa PyTorch)
│   ├── index.py, registry_onnx.py, engine.py
│   ├── build_models.py, validate_onnx.py, evaluate_onnx.py
│   ├── requirements.txt, vercel.json
│   └── models/               # artefak lokal (gitignored)
├── supabase/
│   ├── migrations/001…007_*.sql
│   └── apply_migrations.py
├── tests/
│   ├── backend/test_scoring.py
│   ├── security/test_rls.py
│   └── frontend/ (Playwright: specs, screenshots, playwright-report)
├── docs/
│   ├── PHASE1_AUDIT.md       # audit database & temuan
│   ├── TEST_REPORT.md        # hasil pengujian aktual (pytest, Playwright, evaluasi AI)
│   ├── DEPLOYMENT.md         # panduan environment & deployment
│   └── seed_summary.json     # akun demo & ID data hasil seed
├── .opencode/skills/         # project skills: ui-ux-design, frontend-react, backend-flask,
│                             # supabase-security, ai-matching, testing-playwright, devops-deployment
├── .env.example
└── README.md
```

---

## 5. Menjalankan Proyek (Local)

### Prasyarat
- Python 3.12+, Node.js 20+ (diuji Node 26), Git, Google Chrome.

### a. Environment
Salin `.env.example` → `.env` (root) dan isi:
```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<publishable/anon key>
DATABASE_URL=postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres
```
`frontend/.env` sudah berisi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=/api`.

> **Penting:** gunakan **Session Pooler** (`aws-0-<region>.pooler.supabase.com`), bukan host `db.<ref>.supabase.co` yang hanya IPv6. Jika password mengandung karakter khusus, URL-encode.

### b. Instalasi dependensi
```powershell
python -m pip install -r backend/requirements.txt -r ai-service/requirements.txt
cd frontend; npm install; cd ..
cd tests/frontend; npm install; cd ../..
```

### c. Migrasi database (aditif, sudah diterapkan untuk proyek ini)
```powershell
python supabase/apply_migrations.py   # hanya jalankan file yang belum diterapkan
```
Isi migrasi:
| File | Tujuan |
|---|---|
| `001_fix_grants.sql` | Cabut akses `anon`; beri DML `authenticated` (RLS tetap membatasi); `service_role` penuh; grant EXECUTE trigger; hardening fungsi helper |
| `002_protect_profile_columns.sql` | Trigger penjaga: `role`, `property_id`, `email`, `id` di `profiles` hanya boleh diubah Global Manager / koneksi backend |
| `003_fix_lost_image_storage_policy.sql` | Konvensi path `lost-item-images/<guest_uid>/<property_id>/<file>` + policy SELECT staf berdasarkan properti |
| `004_staff_found_image_read_and_indexes.sql` | Staf boleh membaca foto barang temuan lintas properti (untuk peninjauan); index tanggal |
| `005_embedding_cache.sql` | Tabel cache embedding `item_embeddings` (hanya backend, RLS aktif tanpa policy) |
| `006_guest_matched_found_image_read.sql` | Guest boleh melihat (signed URL) foto barang temuan **hanya** yang menjadi kandidat AI matching untuk laporannya sendiri |

### d. Jalankan tiga service (terminal terpisah)
```powershell
# 1) AI service — port 8001 (unduh model CLIP + MiniLM saat pertama kali, ± 1 GB)
cd ai-service; python app.py
# opsional: sekali saja untuk memuat model:  curl -X POST http://127.0.0.1:8001/warmup

# 2) Backend — port 5000
cd backend; python run.py

# 3) Frontend — port 5173
cd frontend; npm run dev
```
Buka **http://127.0.0.1:5173**. Cek kesehatan: `GET http://127.0.0.1:5000/api/health`.

### e. Seed data demo (sekali, database kosong)
```powershell
python backend/scripts/seed_demo.py
```
Skrip ini membuat 6 properti, 15 akun demo, mengunggah foto contoh (Wikimedia Commons; fallback placeholder), membuat 9 found items + 10 lost reports melalui API, menjalankan AI matching, lalu memproses alur nyata: peninjauan kandidat, klaim disetujui/ditolak, pengembalian (closed, ready_for_collection, preparing_for_return, returned_to_guest), serta backdate sebagian data untuk tren 6 bulan.

### Akun demo (password semua: `Marriott#2026`)
| Role | Email |
|---|---|
| Guest | `guest.ayu@marriott-demo.test`, `guest.daniel@marriott-demo.test` |
| Housekeeping | `hk.bali@…`, `hk.jakarta@…`, `hk.singapore@…`, `hk.tokyo@…`, `hk.sydney@…`, `hk.london@…` |
| Admin | `admin.bali@…`, `admin.jakarta@…`, `admin.singapore@…`, `admin.tokyo@…`, `admin.sydney@…`, `admin.london@…` |
| Global Manager | `manager@marriott-demo.test` |

(`…` = `@marriott-demo.test`; daftar lengkap & ID data ada di `docs/seed_summary.json`.)

---

## 6. API Backend (ringkas)

Semua endpoint berprefix `/api` dan (kecuali `/health`) membutuhkan header `Authorization: Bearer <access_token Supabase>`.

| Area | Endpoint |
|---|---|
| Auth/health | `GET /health`, `GET /me` |
| Properti | `GET /properties`; `POST/PATCH/DELETE /properties[/:id]` (GM) |
| Pengguna | `GET /users` (GM), `PATCH /users/:id` (GM — role & properti) |
| Laporan hilang | `POST /lost-reports` (guest, multipart), `GET /lost-reports`, `GET/PATCH /lost-reports/:id`, `GET /lost-reports/:id/matches`, `POST /lost-reports/:id/matches/run`, `GET /lost-reports/:id/timeline` |
| Barang temuan | `POST /found-items` (hk/admin, multipart), `GET /found-items`, `GET/PATCH /found-items/:id` |
| Hasil AI | `GET /matches`, `PATCH /matches/:id/review` (admin/GM) |
| Klaim | `POST /claims` (guest), `GET /claims`, `GET /claims/:id`, `PATCH /claims/:id/review` (admin/GM) |
| Pengembalian | `GET /returns`, `GET /returns/:id`, `PATCH /returns/:id` (admin/GM) |
| Notifikasi | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Analytics | `GET /analytics/overview?country=&property_id=&date_from=&date_to=` (admin/GM) |
| Dashboard | `GET /dashboard` (ringkasan sesuai role) |
| Audit | `GET /audit-logs` (GM) |

Format error konsisten: `{"error": {"message": "...", "code": "...", "details": {...}}}`.

### AI Service endpoints (`http://127.0.0.1:8001`)
`GET /health`, `GET /config`, `POST /warmup`, `POST /embed/image`, `POST /embed/image-url`, `POST /embed/text`, `POST /embed/item`, `POST /score`, `POST /match`.

Contoh scoring:
```json
POST /score
{
  "lost": {"image_embedding": [...], "text_embedding": [...]},
  "candidates": [{"id": "...", "image_embedding": [...], "text_embedding": [...]}],
  "weights": {"visual": 0.6, "text": 0.4},
  "thresholds": {"high": 85, "medium": 65}
}
```
Bila foto tidak tersedia pada salah satu sisi, bobot dinormalisasi ulang ke modalitas yang tersedia (mis. teks saja) — didokumentasikan di `matching/engine.py`.

---

## 7. Keamanan

- **RLS aktif di 9 tabel** + `item_embeddings`; role `anon` tidak memiliki hak apa pun atas tabel aplikasi.
- Guest hanya melihat laporan/klaim/pengembalian/notifikasi miliknya; housekeeping/admin dibatasi `property_id`; Global Manager lintas properti.
- **Anti-eskalasi role**: trigger `trg_guard_profile_privileges` menolak perubahan `role`, `property_id`, `email`, `id` oleh pemilik akun; registrasi publik selalu menghasilkan role `guest` (trigger `handle_new_user`).
- Validasi server-side di setiap endpoint (kepemilikan, status, transisi, field); otorisasi bukan hanya di UI.
- Upload gambar divalidasi: MIME & format (JPEG/PNG/WEBP), ukuran ≤ 5 MB, isi file diverifikasi Pillow, dimensi minimum 32×32, nama file di-generate ulang.
- Bucket private; akses via signed URL berumur pendek (default 600 detik) setelah otorisasi. Guest tidak dapat mengakses foto barang temuan; staf lintas properti dapat melihat foto barang temuan untuk peninjauan (bukan data pribadi tamu).
- Secret hanya di `.env` (gitignored); `frontend/.env` hanya berisi publishable key. Password tidak pernah disimpan aplikasi (Supabase Auth + bcrypt).
- Audit log untuk setiap aksi penting; notifikasi in-app untuk seluruh peristiwa yang diminta PRD.
- Header keamanan dasar (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`), CORS dibatasi origin frontend.

---

## 8. Pengujian

```powershell
# Unit test engine AI (tanpa model)
python -m pytest tests/backend -q

# Security: RLS & Storage policies via Supabase REST dengan JWT tiap role
python -m pytest tests/security -q

# E2E Playwright (butuh ketiga service berjalan + data seed)
cd tests/frontend; npx playwright test

# Evaluasi AI berlabel (Precision@5, Recall@5, Top-1, FMR)
python ai-service/evaluation/evaluate.py
```

### Hasil pengujian terakhir (22 Desember 2026)
| Suite | Hasil |
|---|---|
| Unit test engine AI | **15 passed** |
| Security RLS + Storage | **17 passed** |
| E2E Playwright (4 role + responsive, pasca penyederhanaan MVP) | **19 passed**, screenshot di `tests/frontend/screenshots/` |
| Frontend `tsc --noEmit` + `npm run build` | lulus |
| Evaluasi AI | Precision@5 0.16 (maks 0.20), Recall@5 1.00, Top-1 Accuracy 1.00, FMR@medium 1.22%, FMR@high 0.00% |

Detail lengkap, cakupan tiap test, bug yang ditemukan selama pengujian, dan catatan performa ada di **`docs/TEST_REPORT.md`** (lihat juga `tests/frontend/screenshots/` dan `ai-service/evaluation/evaluation_results.json`).

> **Catatan performa:** latensi round-trip database dari mesin uji ke pooler Supabase region `eu-west-1` ±0,8 detik per query, sehingga dashboard lokal saat ini ±5–8 detik (di atas target NFR-02 ≤3 detik). AI matching baru ±12–19 detik termasuk embedding CLIP di CPU. Untuk demo lokal fungsi berjalan normal; untuk memenuhi target performa, deploy backend/AI di region yang sama dengan database dan gabungkan query.

---

## 9. Keterbatasan & Catatan Akademik

- Prototype akademik dengan data simulasi; tidak terhubung ke sistem operasional Marriott.
- Model AI memakai pretrained zero-shot (tanpa fine-tuning); evaluasi memakai dataset kecil buatan penyusun (10 laporan × 9 barang) — lihat bagian limitations di `evaluation_results.json`.
- Email konfirmasi pendaftaran memakai layanan email default Supabase; akun demo sudah dikonfirmasi.
- Prediksi biaya/KPI di PRD bersifat ilustratif, bukan hasil pengukuran operasional.
- Foto contoh berasal dari Wikimedia Commons (lisensi bervariasi, hanya untuk demo akademik) atau placeholder acak bila unduhan gagal.

## 10. Lisensi
Proyek akademik — bebas digunakan untuk keperluan pembelajaran UAS AI dalam Bisnis.
