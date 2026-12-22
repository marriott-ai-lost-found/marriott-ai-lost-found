# Deployment & Environment Guide

## 1. Ringkasan Service

| Service | Teknologi | Port lokal | Entry point | Catatan |
|---|---|---|---|---|
| Frontend | Vite + React + TS (static build) | 5173 (dev) / 4173 (preview) | `frontend/` | `npm run build` → `frontend/dist` |
| Backend API | Flask + psycopg pool | 5000 | `backend/run.py` | butuh `.env` root |
| AI Matching | Flask + PyTorch CPU + Transformers | 8001 | `ai-service/app.py` | unduh model saat pertama; cache di `~/.cache/huggingface` |
| Database/Auth/Storage | Supabase (managed) | — | project ref `kqwlrhbjkahkacncsrvv` | region pooler `aws-0-eu-west-1` |

## 2. Environment Variables

### Root `.env` (backend, seed, evaluasi AI)
| Variabel | Wajib | Default | Keterangan |
|---|---|---|---|
| `SUPABASE_URL` | ya | — | `https://<ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | ya | — | publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | tidak | kosong | hanya backend; tidak dipakai untuk fitur inti saat ini |
| `DATABASE_URL` | ya | — | connection string **session pooler** |
| `AI_SERVICE_URL` | tidak | `http://127.0.0.1:8001` | |
| `AI_VISUAL_WEIGHT` / `AI_TEXT_WEIGHT` | tidak | `0.6` / `0.4` | dinormalisasi otomatis |
| `AI_HIGH_THRESHOLD` / `AI_MEDIUM_THRESHOLD` | tidak | `85` / `65` | batas High/Medium |
| `AI_TIMEOUT` | tidak | `180` | detik (panggilan pertama bisa lambat) |
| `BACKEND_HOST` / `BACKEND_PORT` | tidak | `127.0.0.1` / `5000` | |
| `CORS_ORIGINS` | tidak | `http://localhost:5173,http://127.0.0.1:5173` | pisahkan koma |
| `MAX_UPLOAD_MB` | tidak | `5` | validasi gambar |
| `SIGNED_URL_TTL` | tidak | `600` | detik |

### `frontend/.env` (di-bundle ke browser — JANGAN isi secret)
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=/api`.

## 3. Urutan Menjalankan (Development)

```powershell
# Terminal 1 — AI service
cd ai-service; python app.py
# (sekali) muat model: curl.exe -X POST http://127.0.0.1:8001/warmup

# Terminal 2 — Backend
cd backend; python run.py

# Terminal 3 — Frontend
cd frontend; npm run dev
```
Lalu buka http://127.0.0.1:5173.

## 4. Build Produksi (Prototype)

```powershell
cd frontend; npm run build          # hasil: frontend/dist
```
- Sajikan `frontend/dist` dengan web server statis (Nginx, Vercel, Netlify, Cloudflare Pages). Arahkan `/api/*` ke backend (reverse proxy) atau set `VITE_API_BASE_URL` ke URL backend HTTPS dan tambahkan origin frontend ke `CORS_ORIGINS`.
- Backend: jalankan dengan WSGI server produksi, mis. `waitress-serve --port=5000 run:app` (Windows) atau `gunicorn -w 2 -b 0.0.0.0:5000 run:app` (Linux). Set `BACKEND_HOST=0.0.0.0` bila di container/host.
- AI service: proses terpisah dengan memori ≥ 2–3 GB; model diunduh ke cache; set `AI_SERVICE_URL` backend ke URL internal AI service.
- Untuk hosting Supabase baru: terapkan migrasi `supabase/migrations/*.sql` berurutan, buat bucket private `lost-item-images` & `found-item-images` (limit 5 MB; MIME jpeg/png/webp), lalu isi env baru.

### 4a. Deploy Vercel (sudah berjalan)
| Project Vercel | Root Directory | URL produksi | Isi |
|---|---|---|---|
| `marriott-ai-lost-found` | `frontend/` | https://marriott-ai-lost-found.vercel.app | SPA Vite (rewrites SPA di `frontend/vercel.json`) |
| `marriott-ai-lost-found-api` | `backend/` | https://marriott-ai-lost-found-api.vercel.app | Flask WSGI via `backend/index.py`, region `fra1`, `maxDuration` 60 dtk |

Environment variable produksi yang di-set via `vercel env add`:
- Backend: `DATABASE_URL` (pooler), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGINS=https://marriott-ai-lost-found.vercel.app,http://localhost:5173,http://127.0.0.1:5173`, `AI_TIMEOUT=50`, `MAX_UPLOAD_MB=5`.
- Frontend (build-time): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=https://marriott-ai-lost-found-api.vercel.app/api`.

Batasan serverless Vercel untuk backend:
- Body request maksimum 4,5 MB (batas platform). Upload foto ≤ 5 MB secara teknis lolos validasi aplikasi, tetapi berkas > 4,5 MB akan ditolak Vercel; gunakan foto terkompresi saat demo online.
- `GET /api/health` di Vercel menunjukkan `database: true` dan `ai_service.status: unavailable` selama AI service belum di-host terpisah.
- Cold start Python function pertama kali ±1–3 detik; setelah hangat respons lebih cepat daripada lokal karena function berada di Frankfurt (dekat pooler `eu-west-1`).

### 4b. Host AI Matching Service terpisah (agar matching baru jalan di produksi)
Model CLIP + multilingual MiniLM (±1 GB) tidak muat di serverless Vercel. Opsi hosting:
1. **Hugging Face Spaces (Docker, CPU gratis)** — buat Space baru, isi `Dockerfile` berbasis `python:3.12-slim`, install `torch` CPU + `requirements.txt`, pre-download model saat build, jalankan `gunicorn -b 0.0.0.0:7860 --timeout 300 app:app`. URL publik Space dipakai sebagai `AI_SERVICE_URL` (mis. `https://<user>-<space>.hf.space`).
2. **Railway / Render / Fly.io** — container dengan RAM ≥ 2 GB, region sedekat mungkin dengan Frankfurt/Supabase; jalankan `gunicorn -b 0.0.0.0:$PORT --timeout 300 app:app`.

Setelah URL AI didapat:
```powershell
cd backend
"https://<url-ai-service>" | vercel env add AI_SERVICE_URL -e production --force
vercel deploy --prod --yes
```
Lalu cek `https://marriott-ai-lost-found-api.vercel.app/api/health` → `ai_service.status` harus `ok` (panggil `POST <url-ai>/warmup` dulu bila model belum dimuat).

## 5. Checklist Sebelum Demo
- [ ] `GET /api/health` → `database: true`, `ai_service.status: ok`.
- [ ] `python backend/scripts/seed_demo.py` selesai tanpa error (database kosong).
- [ ] `python -m pytest tests/backend -q` lulus.
- [ ] `python -m pytest tests/security -q` lulus.
- [ ] `cd tests/frontend && npx playwright test` lulus.
- [ ] `python ai-service/evaluation/evaluate.py` menghasilkan `evaluation_results.json`.
- [ ] `.env` tidak masuk git (`git status` bersih dari secret).

## 6. Troubleshooting
| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `connection failed ... ENOTFOUND` / timeout DB | memakai host `db.<ref>.supabase.co` (IPv6 saja) | pakai session pooler `aws-0-eu-west-1.pooler.supabase.com` |
| `password authentication failed` | password salah / karakter khusus belum di-URL-encode | reset password DB, encode `@ : / ? #` |
| `42501 permission denied for table` via Data API | migrasi 001 belum diterapkan | `python supabase/apply_migrations.py` |
| Backend membalas `503 ai_unavailable` | AI service belum jalan / masih memuat model | jalankan `ai-service/app.py`, tunggu `/warmup` selesai |
| Foto tidak tampil | signed URL kedaluwarsa (600 dtk) atau policy storage | muat ulang halaman; cek migrasi 003/004 |
| Login gagal "Email not confirmed" | mendaftar akun baru, email belum dikonfirmasi | konfirmasi via email atau gunakan akun demo seed |
| Playwright error "channel chrome not found" | Chrome tidak terpasang | pasang Chrome atau ubah config ke `channel: 'msedge'` |

## 7. Git/GitHub & Vercel
Repo publik: https://github.com/marriott-ai-lost-found/marriott-ai-lost-found (branch `main`). Alur update:
```powershell
cd marriott-ai-lost-found
git add -A
git commit -m "deskripsi perubahan"
git push
```
Vercel CLI sudah login di mesin pengembang (`npx vercel whoami` → `santiniputri26-4860`). Deploy ulang manual: `cd backend; npx vercel deploy --prod --yes` lalu `cd ..\frontend; npx vercel deploy --prod --yes`. Folder `.vercel/` dan `.env.local` buatan CLI sudah di-.gitignore.
