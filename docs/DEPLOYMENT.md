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

## 7. Git/GitHub
```powershell
cd marriott-ai-lost-found
git init
git add .
git status            # pastikan .env, seed_assets/, node_modules/, dist/ tidak ikut
git commit -m "feat: Marriott AI Lost & Found Matching System (academic prototype)"
```
Hubungkan remote dan push hanya setelah repo GitHub disiapkan oleh pemilik proyek.
