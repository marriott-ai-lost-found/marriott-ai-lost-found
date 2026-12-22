# AI Matching Service — versi ringan ONNX (Vercel)

Layanan ini adalah padanan ringan dari `ai-service/` (CLIP ViT-B/32 + multilingual MiniLM) yang
dikemas untuk **Vercel Function**: model diekspor ke ONNX dan dikuantisasi INT8 sehingga total
bundle + model muat di batas fungsi serverless, tanpa PyTorch.

## Isi folder
| File | Fungsi |
|---|---|
| `index.py` | Flask app (entrypoint Vercel, variabel `app`), endpoint sama dengan `ai-service/app.py` |
| `registry_onnx.py` | Pemuatan sesi ONNX Runtime + preprocessing gambar CLIP + tokenizer MiniLM |
| `engine.py` | Cosine similarity, skor gabungan 0,6/0,4, ambang 85/65 (identik dengan `ai-service/matching/engine.py`) |
| `requirements.txt` | Dependensi runtime ringan untuk Vercel (tanpa torch/transformers) |
| `vercel.json` | Framework `flask`, region `fra1`, `maxDuration` 60 dtk, `includeFiles: models/**` |
| `build_models.py` | Skrip sekali jalan di mesin dev: ekspor model ke ONNX + kuantisasi INT8 |
| `validate_onnx.py` | Cek paritas embedding & preprocessing terhadap pipeline PyTorch asli |
| `evaluate_onnx.py` | Evaluasi ulang dataset berlabel (Top-1, Recall@5, P@5, FMR) dengan mesin ONNX |
| `models/` | **Artefak lokal, tidak di-commit** (masuk `.gitignore`): `clip_vision_int8.onnx`, `text_int8.onnx`, `tokenizer.json`, `meta.json` |

## Membangun model (sekali, di mesin dev)
Butuh `torch`, `transformers`, `onnx`, `onnxruntime` (sudah terpasang di lingkungan pengembangan):

```powershell
python ai-service-onnx/build_models.py     # ~3-5 menit, model diambil dari cache Hugging Face
python ai-service-onnx/validate_onnx.py    # cek cosine vs PyTorch + preprocessing
python ai-service-onnx/evaluate_onnx.py    # evaluasi metrik dataset berlabel
```

## Menjalankan lokal
```powershell
cd ai-service-onnx
python index.py          # default port 8002 (AI_SERVICE_PORT untuk mengubah)
```

## Deploy ke Vercel
Project Vercel `marriott-ai-service` (root directory = `ai-service-onnx/`). Karena `models/` tidak
di-commit ke Git, deploy dilakukan dari mesin yang sudah menjalankan `build_models.py`:

```powershell
cd ai-service-onnx
npx vercel link --project marriott-ai-service --yes
npx vercel deploy --prod --yes
```

Lalu arahkan backend:
```powershell
cd ..\backend
"https://<url-ai-service>" | npx vercel env add AI_SERVICE_URL -e production --force
npx vercel deploy --prod --yes
```
Pastikan `GET https://marriott-ai-lost-found-api.vercel.app/api/health` melaporkan
`ai_service.status = ok`.
