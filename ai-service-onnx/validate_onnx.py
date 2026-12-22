"""Validasi paritas model ONNX INT8 terhadap pipeline PyTorch asli (registry ai-service)."""
from __future__ import annotations

import sys
import time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "ai-service"))
sys.path.insert(0, str(HERE))

from registry_onnx import registry as onnx_reg  # noqa: E402


def cosine(a, b) -> float:
    a = np.asarray(a, dtype="float64")
    b = np.asarray(b, dtype="float64")
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))


def main() -> None:
    from models.registry import registry as torch_reg  # noqa: E402

    texts = [
        "Jam tangan analog silver dengan tali kulit coklat, ada goresan halus di kaca. Jewelry & Watches",
        "Silver analog wristwatch with a brown leather strap and a scratch on the glass. Jewelry & Watches",
        "Black leather wallet with several business cards and a transit card inside. Brown",
        "Tas ransel hitam kanvas, ada laptop dan charger di dalamnya.",
    ]
    assets = sorted((ROOT / "seed_assets").glob("*.jpg"))[:4] + sorted((ROOT / "seed_assets").glob("*.png"))[:2]
    print("texts:", len(texts), "images:", len(assets))

    t0 = time.time()
    torch_t = torch_reg.embed_texts(texts)
    t_torch_t = time.time() - t0
    t0 = time.time()
    onnx_t = onnx_reg.embed_texts(texts)
    t_onnx_t = time.time() - t0
    print(f"TEXT torch {t_torch_t:.2f}s vs onnx {t_onnx_t:.2f}s")
    for i, txt in enumerate(texts):
        print(f"  text[{i}] dim={len(onnx_t[i])} cosine(torch,onnx)={cosine(torch_t[i], onnx_t[i]):.5f}")

    for p in assets:
        data = p.read_bytes()
        t0 = time.time()
        a = torch_reg.embed_image_bytes(data)
        ta = time.time() - t0
        t0 = time.time()
        b = onnx_reg.embed_image_bytes(data)
        tb = time.time() - t0
        print(f"  image {p.name:28s} dim={len(b)} cosine={cosine(a, b):.5f} (torch {ta:.2f}s, onnx {tb:.2f}s)")

    # paritas preprocessing tokenizer & gambar terhadap HF
    from transformers import AutoTokenizer, CLIPImageProcessor
    from PIL import Image
    from registry_onnx import preprocess_image

    tok = AutoTokenizer.from_pretrained("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")
    ref = tok(texts[:2], padding=True, truncation=True, max_length=128)
    onnx_reg._load()
    enc = onnx_reg._tokenizer.encode_batch(texts[:2])
    same_ids = [e.ids for e in enc] == ref["input_ids"]
    same_mask = [e.attention_mask for e in enc] == ref["attention_mask"]
    print("tokenizer ids sama dengan HF:", same_ids, "| attention mask sama:", same_mask)

    proc = CLIPImageProcessor.from_pretrained("openai/clip-vit-base-patch32")
    ok = True
    worst = 1.0
    for p in assets:
        img = Image.open(p).convert("RGB")
        ref_px = proc(images=img, return_tensors="np")["pixel_values"].astype("float32")
        our_px = preprocess_image(p.read_bytes())
        diff = float(np.max(np.abs(ref_px - our_px)))
        worst = min(worst, cosine(ref_px.ravel(), our_px.ravel()))
        if diff > 0.02:
            ok = False
            print(f"  preprocess beda pada {p.name}: maxdiff={diff:.4f} size={img.size}")
    print(f"preprocessing gambar: maxdiff kecil={ok} cosine terburuk={worst:.6f}")
    print("onnx load seconds:", onnx_reg.last_load_seconds)


if __name__ == "__main__":
    main()
