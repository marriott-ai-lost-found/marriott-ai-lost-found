"""Evaluasi AI Matching (PRD §5.4): Precision@5, Recall@5, Top-1 Accuracy, False Match Rate.

Dataset berlabel: evaluation/dataset.json (10 lost reports x 9 found items = 90 pasangan).
Model: CLIP openai/clip-vit-base-patch32 + sentence-transformers paraphrase-multilingual-MiniLM-L12-v2.
Tidak ada training/fine-tuning (zero-shot pretrained models) -> tidak ada data leakage.

Jalankan:  python ai-service/evaluation/evaluate.py [--visual 0.6] [--text 0.4] [--high 85] [--medium 65]
Output:    evaluation/evaluation_results.json + tabel ringkas di konsol.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

EVAL_DIR = Path(__file__).resolve().parent
AI_ROOT = EVAL_DIR.parent
sys.path.insert(0, str(AI_ROOT))

from matching.engine import score_candidates  # noqa: E402
from models.registry import registry  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--visual", type=float, default=0.6)
    parser.add_argument("--text", type=float, default=0.4)
    parser.add_argument("--high", type=float, default=85.0)
    parser.add_argument("--medium", type=float, default=65.0)
    parser.add_argument("--name", default="evaluation_results.json")
    parser.add_argument("--dataset", default=str(EVAL_DIR / "dataset.json"))
    args = parser.parse_args()

    dataset_path = Path(args.dataset)
    if not dataset_path.is_absolute():
        dataset_path = (EVAL_DIR / dataset_path).resolve()
    data = json.loads(dataset_path.read_text(encoding="utf-8"))
    image_dir = (dataset_path.parent / data.get("image_dir", "../../seed_assets")).resolve()
    weights = {"visual": args.visual, "text": args.text}
    thresholds = {"high": args.high, "medium": args.medium}

    started = time.time()
    print("Memuat model & menghitung embedding...")
    cand_text_vecs = registry.embed_texts([c["text"] for c in data["candidates"]])
    cands = []
    for c, tvec in zip(data["candidates"], cand_text_vecs):
        ivec = None
        if c.get("image"):
            img_path = image_dir / c["image"]
            if img_path.exists():
                ivec = registry.embed_image_bytes(img_path.read_bytes())
        cands.append({"id": c["id"], "text_embedding": tvec, "image_embedding": ivec})

    precisions, recalls, top1s = [], [], []
    relevant_total = 0
    retrieved_relevant = 0
    nonrel_pairs = 0
    false_matches_medium = 0
    false_matches_high = 0
    per_query = []

    for lost in data["lost"]:
        tvec = registry.embed_texts([lost["text"]])[0]
        ivec = None
        if lost.get("image"):
            p = image_dir / lost["image"]
            if p.exists():
                ivec = registry.embed_image_bytes(p.read_bytes())
        results = score_candidates(
            {"text_embedding": tvec, "image_embedding": ivec}, cands, weights, thresholds
        )
        qrels = set(data["qrels"].get(lost["id"], []))
        top5 = results[:5]
        hits5 = [r for r in top5 if r["id"] in qrels]
        k = min(5, len(results))
        precisions.append(len(hits5) / k if k else 0.0)
        recalls.append(len(hits5) / len(qrels) if qrels else 1.0)  # query tanpa item relevan: recall tidak didefinisikan -> dihitung 1
        relevant_total += len(qrels)
        retrieved_relevant += len(hits5)
        if qrels:
            top1s.append(1.0 if results[0]["id"] in qrels else 0.0)
        for r in results:
            if r["id"] not in qrels:
                nonrel_pairs += 1
                if (r["combined_similarity"] or 0) >= args.medium:
                    false_matches_medium += 1
                if (r["combined_similarity"] or 0) >= args.high:
                    false_matches_high += 1
        per_query.append(
            {
                "lost_id": lost["id"],
                "relevant": sorted(qrels),
                "top5": [{"id": r["id"], "combined": r["combined_similarity"], "visual": r["visual_similarity"], "text": r["text_similarity"], "level": r["match_level"]} for r in top5],
                "top1_hit": bool(qrels) and results[0]["id"] in qrels,
            }
        )
        print(f"\n{lost['id']} → top5: " + ", ".join(f"{r['id']}({r['combined_similarity']}%)" for r in top5))
        if qrels:
            print(f"   ground truth: {sorted(qrels)} | top1 hit: {per_query[-1]['top1_hit']}")

    queries_with_relevant = sum(1 for q in data["qrels"].values() if q)
    query_level_recall = sum(r for r, q in zip(recalls, data["lost"]) if data["qrels"].get(q["id"])) / queries_with_relevant
    metrics = {
        "precision_at_5": round(sum(precisions) / len(precisions), 4),
        "recall_at_5": round(query_level_recall, 4),
        "recall_at_5_micro": round(retrieved_relevant / relevant_total, 4) if relevant_total else None,
        "top_1_accuracy": round(sum(top1s) / len(top1s), 4) if top1s else None,
        "false_match_rate_at_medium": round(false_matches_medium / nonrel_pairs, 4) if nonrel_pairs else None,
        "false_match_rate_at_high": round(false_matches_high / nonrel_pairs, 4) if nonrel_pairs else None,
        "queries_total": len(data["lost"]),
        "queries_with_relevant_item": queries_with_relevant,
        "candidates_total": len(data["candidates"]),
        "pairs_total": len(data["lost"]) * len(data["candidates"]),
        "relevant_pairs": relevant_total,
        "non_relevant_pairs": nonrel_pairs,
    }
    report = {
        "config": {"weights": weights, "thresholds": thresholds, "dataset": dataset_path.name},
        "metrics": metrics,
        "per_query": per_query,
        "limitations": [
            "Dataset kecil (10 laporan x 9 barang) dan hanya untuk prototipe akademik.",
            "Sebagian foto diambil dari Wikimedia Commons (lisensi bervariasi) atau placeholder acak bila unduhan gagal.",
            "Tidak ada fine-tuning; model pretrained zero-shot sehingga tidak ada pembagian train/test.",
            "Label relevansi ditentukan oleh penyusun berdasarkan skenario, bukan penilaian petugas hotel nyata.",
            "Recall@5 untuk query tanpa item relevan tidak didefinisikan dan dikecualikan dari rata-rata.",
        ],
        "elapsed_seconds": round(time.time() - started, 1),
    }
    out_path = EVAL_DIR / args.name
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\n=== METRICS ===")
    for k, v in metrics.items():
        print(f"  {k}: {v}")
    print(f"Disimpan ke {out_path}")


if __name__ == "__main__":
    main()
