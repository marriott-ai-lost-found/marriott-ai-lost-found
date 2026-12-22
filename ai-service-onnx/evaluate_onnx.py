"""Evaluasi dataset berlabel memakai model ONNX INT8 (paritas dengan evaluation/evaluate.py)."""
from __future__ import annotations

import json
import time
from pathlib import Path

from engine import score_candidates
from registry_onnx import registry

HERE = Path(__file__).resolve().parent
DATASET = HERE.parent / "ai-service" / "evaluation" / "dataset.json"
OUT = HERE / "evaluation_results_onnx.json"


def main() -> None:
    data = json.loads(DATASET.read_text(encoding="utf-8"))
    image_dir = (DATASET.parent / data.get("image_dir", "../../seed_assets")).resolve()
    weights = {"visual": 0.6, "text": 0.4}
    thresholds = {"high": 85.0, "medium": 65.0}
    started = time.time()

    cand_vecs = registry.embed_texts([c["text"] for c in data["candidates"]])
    cands = []
    for c, tvec in zip(data["candidates"], cand_vecs):
        ivec = None
        if c.get("image"):
            p = image_dir / c["image"]
            if p.exists():
                ivec = registry.embed_image_bytes(p.read_bytes())
        cands.append({"id": c["id"], "text_embedding": tvec, "image_embedding": ivec})

    precisions, recalls, top1s = [], [], []
    nonrel = fm_medium = fm_high = 0
    per_query = []
    for lost in data["lost"]:
        tvec = registry.embed_texts([lost["text"]])[0]
        ivec = None
        if lost.get("image"):
            p = image_dir / lost["image"]
            if p.exists():
                ivec = registry.embed_image_bytes(p.read_bytes())
        results = score_candidates({"text_embedding": tvec, "image_embedding": ivec}, cands, weights, thresholds)
        qrels = set(data["qrels"].get(lost["id"], []))
        top5 = results[:5]
        hits = [r for r in top5 if r["id"] in qrels]
        precisions.append(len(hits) / min(5, len(results)))
        if qrels:
            recalls.append(len(hits) / len(qrels))
            top1s.append(1.0 if results[0]["id"] in qrels else 0.0)
        for r in results:
            if r["id"] not in qrels:
                nonrel += 1
                if (r["combined_similarity"] or 0) >= 65:
                    fm_medium += 1
                if (r["combined_similarity"] or 0) >= 85:
                    fm_high += 1
        per_query.append(
            {
                "lost_id": lost["id"],
                "top5": [
                    {"id": r["id"], "combined": r["combined_similarity"], "visual": r["visual_similarity"],
                     "text": r["text_similarity"], "level": r["match_level"]}
                    for r in top5
                ],
                "top1_hit": bool(qrels) and results[0]["id"] in qrels,
            }
        )
        print(lost["id"], "->", ", ".join(f"{r['id']}({r['combined_similarity']}%)" for r in top5))

    metrics = {
        "precision_at_5": round(sum(precisions) / len(precisions), 4),
        "recall_at_5": round(sum(recalls) / len(recalls), 4) if recalls else None,
        "top_1_accuracy": round(sum(top1s) / len(top1s), 4) if top1s else None,
        "false_match_rate_at_medium": round(fm_medium / nonrel, 4) if nonrel else None,
        "false_match_rate_at_high": round(fm_high / nonrel, 4) if nonrel else None,
        "pairs_total": len(data["lost"]) * len(data["candidates"]),
        "non_relevant_pairs": nonrel,
    }
    report = {"engine": "onnx-int8", "metrics": metrics, "per_query": per_query,
              "elapsed_seconds": round(time.time() - started, 1)}
    OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("METRICS:", json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
