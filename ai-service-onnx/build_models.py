"""Ekspor model AI (CLIP vision + multilingual MiniLM) ke ONNX INT8 untuk layanan ringan.

Dijalankan sekali di mesin pengembang (butuh torch, transformers, onnx, onnxruntime):

    python ai-service-onnx/build_models.py

Hasil di ai-service-onnx/models/:
  clip_vision_int8.onnx   encoder visual CLIP ViT-B/32 (512-d, sudah diproyeksikan)
  minilm_int8.onnx        encoder teks multilingual MiniLM-L12 (384-d, mean pooling + L2)
  tokenizer.json          tokenizer MiniLM (Hugging Face `tokenizers`)
  meta.json               nama model, dimensi, versi

Model fp32 antara dihapus setelah kuantisasi agar hemat disk.
"""
from __future__ import annotations

import json
import shutil
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

OUT = Path(__file__).resolve().parent / "models"
OUT.mkdir(parents=True, exist_ok=True)
CLIP_ID = "openai/clip-vit-base-patch32"
TEXT_ID = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
OPSET = 17


class ClipVisionWrap(nn.Module):
    def __init__(self, model: nn.Module) -> None:
        super().__init__()
        self.model = model

    def forward(self, pixel_values: torch.Tensor) -> torch.Tensor:
        out = self.model(pixel_values=pixel_values)
        embeds = getattr(out, "image_embeds", None)
        if embeds is None:
            embeds = out[0] if isinstance(out, (tuple, list)) else out
        return embeds


class TextWrap(nn.Module):
    """Mean pooling + L2 normalize, identik dengan SentenceTransformer.encode(normalize=True)."""

    def __init__(self, bert: nn.Module) -> None:
        super().__init__()
        self.bert = bert

    def forward(self, input_ids: torch.Tensor, attention_mask: torch.Tensor) -> torch.Tensor:
        hidden = self.bert(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        mask = attention_mask.unsqueeze(-1).to(hidden.dtype)
        summed = (hidden * mask).sum(dim=1)
        counts = mask.sum(dim=1).clamp(min=1e-9)
        mean = summed / counts
        return F.normalize(mean, p=2, dim=1)


def _export(path: Path, model: nn.Module, args: tuple, input_names, output_names, dynamic_axes=None) -> None:
    model.eval()
    with torch.no_grad():
        try:
            torch.onnx.export(
                model, args, str(path), input_names=input_names, output_names=output_names,
                dynamic_axes=dynamic_axes, opset_version=OPSET, do_constant_folding=True, dynamo=False,
            )
            print(f"  exported (legacy) {path.name}: {path.stat().st_size / 1e6:.1f} MB")
        except Exception as exc:  # torch baru tanpa exporter legacy
            print("  legacy export gagal, coba dynamo=True:", repr(exc)[:160])
            torch.onnx.export(
                model, args, str(path), input_names=input_names, output_names=output_names,
                opset_version=OPSET, dynamo=True,
            )
            print(f"  exported (dynamo) {path.name}: {path.stat().st_size / 1e6:.1f} MB")


def _quantize(src: Path, dst: Path, op_types=("MatMul", "Gemm")) -> None:
    """Dynamic INT8 per-tensor.

    Catatan: per_channel=True terbukti menaikkan skor palsu secara drastis pada
    eksperimen (FMR@medium 1% -> 71%), jadi sengaja memakai per_channel=False.
    """
    from onnxruntime.quantization import QuantType, quantize_dynamic

    quantize_dynamic(
        model_input=str(src), model_output=str(dst), per_channel=False,
        reduce_range=False, weight_type=QuantType.QInt8, op_types_to_quantize=list(op_types),
    )
    print(f"  quantized {dst.name}: {dst.stat().st_size / 1e6:.1f} MB (dari {src.stat().st_size / 1e6:.1f} MB)")


def build_clip() -> None:
    from transformers import CLIPVisionModelWithProjection

    print("[1/2] CLIP vision encoder ...")
    t0 = time.time()
    model = CLIPVisionModelWithProjection.from_pretrained(CLIP_ID, attn_implementation="eager").eval()
    wrap = ClipVisionWrap(model)
    fp32 = OUT / "clip_vision_fp32.onnx"
    _export(
        fp32, wrap, (torch.zeros(1, 3, 224, 224),), ["pixel_values"], ["image_embeds"],
        {"pixel_values": {0: "batch"}, "image_embeds": {0: "batch"}},
    )
    _quantize(fp32, OUT / "clip_vision_int8.onnx")
    fp32.unlink(missing_ok=True)
    print(f"  CLIP selesai dalam {time.time() - t0:.1f} dtk")


def build_text() -> None:
    from transformers import AutoModel, AutoTokenizer

    print("[2/2] Multilingual MiniLM text encoder ...")
    t0 = time.time()
    tok = AutoTokenizer.from_pretrained(TEXT_ID)
    bert = AutoModel.from_pretrained(TEXT_ID, attn_implementation="eager").eval()
    wrap = TextWrap(bert)
    batch = tok(["jalan tol", "a black leather wallet"], padding=True, truncation=True, max_length=128, return_tensors="pt")
    args = (batch["input_ids"].long(), batch["attention_mask"].long())
    fp32 = OUT / "text_fp32.onnx"
    _export(
        fp32, wrap, args, ["input_ids", "attention_mask"], ["text_embeds"],
        {"input_ids": {0: "batch", 1: "seq"}, "attention_mask": {0: "batch", 1: "seq"}, "text_embeds": {0: "batch"}},
    )
    # Sertakan Gather agar matriks embedding (250k x 384) ikut terkuantisasi INT8.
    _quantize(fp32, OUT / "text_int8.onnx", op_types=("MatMul", "Gemm", "Gather"))
    fp32.unlink(missing_ok=True)
    # salin tokenizer.json dari cache HF (tokenizers.Tokenizer.from_file)
    from transformers.utils import cached_file

    src_tok = cached_file(TEXT_ID, "tokenizer.json")
    shutil.copyfile(src_tok, OUT / "tokenizer.json")
    print(f"  tokenizer.json disalin ({Path(src_tok).stat().st_size / 1e6:.1f} MB); MiniLM selesai dalam {time.time() - t0:.1f} dtk")


def main() -> None:
    import sys

    only = sys.argv[1].lower() if len(sys.argv) > 1 else "all"
    if only in ("all", "clip"):
        build_clip()
    if only in ("all", "text"):
        build_text()
    meta = {
        "clip_model": CLIP_ID,
        "text_model": TEXT_ID,
        "clip_onnx": "clip_vision_int8.onnx",
        "text_onnx": "text_int8.onnx",
        "image_dim": 512,
        "text_dim": 384,
        "max_seq_length": 128,
        "quantization": "dynamic-int8",
        "opset": OPSET,
    }
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("Selesai. Ukuran folder models:")
    for f in sorted(OUT.iterdir()):
        print(f"  {f.name:28s} {f.stat().st_size / 1e6:7.1f} MB")


if __name__ == "__main__":
    main()
