---
name: marriott-ai-matching
description: AI matching service conventions for Marriott Lost & Found (CLIP image embeddings, multilingual Sentence Transformers text embeddings, cosine similarity, weighted combined score, thresholds, evaluation metrics). Use when changing the AI service, scoring, weights, or evaluation.
---

# AI Matching System (ai-service/)

- Service: Flask app `ai-service/app.py` on port 8001. Models lazy-loaded in `ai-service/models/registry.py` on CPU:
  - Image: `openai/clip-vit-base-patch32` (`CLIPModel.get_image_features`, L2-normalized, 512-dim).
  - Text: `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (L2-normalized, 384-dim).
- Endpoints: `GET /health`, `GET /config`, `POST /warmup`, `POST /embed/image` (multipart), `POST /embed/image-url`, `POST /embed/text`, `POST /embed/item`, `POST /score` (pure scoring on embeddings), `POST /match` (convenience embed+score).
- Scoring (`ai-service/matching/engine.py`):
  - cosine similarity → percentage `clip(cos,0,1)*100`, rounded 2 decimals.
  - `Combined = w_visual*visual + w_text*text`, default 0.6/0.4 (normalized weights). If one modality is missing (no photo), weights renormalize to the available modality.
  - Levels: `high >= 85`, `medium >= 65` else `low` (configurable via payload weights/thresholds or env `AI_VISUAL_WEIGHT`, `AI_TEXT_WEIGHT`, `AI_HIGH_THRESHOLD`, `AI_MEDIUM_THRESHOLD`).
- Backend orchestrates matching (`backend/app/services/matching.py`): cached embeddings in `public.item_embeddings` (text + image), candidates = found items with status stored/matched/claim_pending across all properties, top 12 saved to `match_results` upsert. Image failures degrade gracefully to text-only.
- AI only recommends; admin review (`match_results.review_status`) is required before a guest can claim.
- Evaluation: `python ai-service/evaluation/evaluate.py` uses `evaluation/dataset.json` (10 lost × 9 candidates, 8 relevant, hard negatives) and writes `evaluation/evaluation_results.json` with Precision@5, Recall@5, Top-1 Accuracy, False Match Rate and documented limitations. Dataset images live in `seed_assets/` created by `backend/scripts/seed_demo.py`.
- Unit tests (no model download): `pytest tests/backend -q`.
