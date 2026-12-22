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
| `GUEST_EMAIL` / `GUEST_PASSWORD` | ya (untuk alur publik) | akun walk-in demo | akun tamu internal (role guest) untuk unggah foto & signed URL laporan tamu tanpa akun; jangan diekspos ke frontend |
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
| `marriott-ai-lost-found-api` | `backend/` | https://marriott-ai-lost-found-api.vercel.app | Flask WSGI via `backend/index.py`, region `fra1`, `maxDuration` 120 dtk |
| `marriott-ai-service` | `ai-service-onnx/` | https://marriott-ai-service.vercel.app | Flask + ONNX Runtime (CLIP vision + MiniLM INT8), region `fra1`, `maxDuration` 60 dtk |

Environment variable produksi yang di-set via `vercel env add`:
- Backend: `DATABASE_URL` (pooler), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGINS=https://marriott-ai-lost-found.vercel.app,http://localhost:5173,http://127.0.0.1:5173`, `AI_SERVICE_URL=https://marriott-ai-service.vercel.app`, `AI_TIMEOUT=50`, `MAX_UPLOAD_MB=5`, `GUEST_EMAIL` & `GUEST_PASSWORD` (secret; akun tamu internal walk-in).
- Frontend (build-time): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=https://marriott-ai-lost-found-api.vercel.app/api`.
- AI service: `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` (fungsi Python dengan model ONNX > batas standar), `VERCEL_ANALYZE_BUILD_OUTPUT=1` (opsional untuk log ukuran).

Catatan serverless Vercel:
- Body request maksimum 4,5 MB (batas platform). Frontend kini mengompres otomatis foto > 3,6 MB di browser (`frontend/src/lib/image.ts`) sehingga unggahan foto ≤ 5 MB tetap berhasil di produksi.
- Cold start Python function ±1–3 dtk; AI service memuat sesi ONNX ±2 dtk pada request pertama setelah idle, selanjutnya inferensi teks ±0,3–0,6 dtk dan gambar ±1–2 dtk.

### 4b. AI Matching Service ringan (ONNX INT8) di Vercel
Model PyTorch CLIP + MiniLM (±1 GB) tidak muat di serverless. `ai-service-onnx/` mengekspor CLIP vision encoder (512-d) dan multilingual MiniLM (384-d, mean pooling + L2 normalize) ke ONNX lalu dikuantisasi INT8:
- `python ai-service-onnx/build_models.py` — butuh torch/transformers/onnx/onnxruntime di mesin dev; hasil di `ai-service-onnx/models/` (gitignored): `clip_vision_int8.onnx` (±96 MB), `text_int8.onnx` (±118 MB), `tokenizer.json` (±9 MB), `meta.json`.
- `python ai-service-onnx/validate_onnx.py` — cek paritas tokenizer/preprocessing/embedding terhadap pipeline PyTorch.
- `python ai-service-onnx/evaluate_onnx.py` — evaluasi dataset berlabel: Precision@5 0,16 · Recall@5 1,00 · Top-1 1,00 · FMR@medium 0% · FMR@high 0%.
- Deploy: `cd ai-service-onnx; vercel deploy --prod --yes --archive=tgz` (flag `--archive=tgz` wajib karena model > 100 MB). Pin `tokenizers==0.23.3` di `requirements.txt` (tokenizers 1.x mengubah API `enable_truncation`).

Verifikasi cepat setelah deploy:
```powershell
curl.exe -s https://marriott-ai-service.vercel.app/health
curl.exe -s -X POST https://marriott-ai-service.vercel.app/warmup
curl.exe -s https://marriott-ai-lost-found-api.vercel.app/api/health   # ai_service.status = ok
```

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
