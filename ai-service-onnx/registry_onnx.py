"""Registry model ONNX INT8 (CLIP vision + multilingual MiniLM) tanpa PyTorch.

Preprocessing dibuat identik dengan pipeline Hugging Face:
- Gambar: resize shortest-edge 224 BICUBIC, center crop 224, rescale 1/255, normalisasi CLIP.
- Teks: tokenizer MiniLM (max_length 128), mean pooling, L2 normalize (sudah di dalam graph).
"""
from __future__ import annotations

import io
import json
import os
import threading
import time
from pathlib import Path
from typing import Iterable

import numpy as np

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = Path(os.getenv("AI_ONNX_MODELS_DIR", str(BASE_DIR / "models")))

_META = json.loads((MODELS_DIR / "meta.json").read_text(encoding="utf-8"))
CLIP_MODEL_NAME = os.getenv("CLIP_MODEL_NAME", _META["clip_model"])
TEXT_MODEL_NAME = os.getenv("TEXT_MODEL_NAME", _META["text_model"])

CLIP_SIZE = 224
CLIP_MEAN = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32).reshape(1, 1, 3)
CLIP_STD = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32).reshape(1, 1, 3)
MAX_SEQ_LENGTH = int(_META.get("max_seq_length", 128))


def preprocess_image(data: bytes) -> np.ndarray:
    """Byte gambar -> tensor float32 [1, 3, 224, 224] sesuai CLIPImageProcessor."""
    from PIL import Image, UnidentifiedImageError

    try:
        image = Image.open(io.BytesIO(data))
        image.load()
        image = image.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError(f"Gambar tidak valid: {exc}") from exc

    width, height = image.size
    if width <= 0 or height <= 0:
        raise ValueError("Gambar tidak valid: ukuran kosong")
    if width <= height:
        new_w, new_h = CLIP_SIZE, max(CLIP_SIZE, int(height * CLIP_SIZE / width))
    else:
        new_w, new_h = max(CLIP_SIZE, int(width * CLIP_SIZE / height)), CLIP_SIZE
    if (new_w, new_h) != (width, height):
        image = image.resize((new_w, new_h), Image.Resampling.BICUBIC)
    left = (new_w - CLIP_SIZE) // 2
    top = (new_h - CLIP_SIZE) // 2
    image = image.crop((left, top, left + CLIP_SIZE, top + CLIP_SIZE))
    arr = np.asarray(image, dtype=np.float32) / 255.0
    arr = (arr - CLIP_MEAN) / CLIP_STD
    return np.ascontiguousarray(np.transpose(arr, (2, 0, 1))[None, ...], dtype=np.float32)


class OnnxRegistry:
    """Lazy loader thread-safe: sesi ONNX dimuat sekali per instance function."""

    def __init__(self, models_dir: Path | None = None) -> None:
        self._dir = models_dir or MODELS_DIR
        self._lock = threading.Lock()
        self._image_session = None
        self._text_session = None
        self._tokenizer = None
        self.last_load_seconds: float | None = None

    @property
    def models_loaded(self) -> bool:
        return self._image_session is not None and self._text_session is not None

    def _session(self, filename: str):
        import onnxruntime as ort

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = int(os.getenv("AI_ONNX_THREADS", "2"))
        opts.inter_op_num_threads = 1
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        return ort.InferenceSession(str(self._dir / filename), sess_options=opts, providers=["CPUExecutionProvider"])

    def _load(self) -> None:
        if self.models_loaded:
            return
        with self._lock:
            if self.models_loaded:
                return
            started = time.time()
            if self._image_session is None:
                self._image_session = self._session(_META.get("clip_onnx", "clip_vision_int8.onnx"))
            if self._text_session is None:
                text_session = self._session(_META.get("text_onnx", "text_int8.onnx"))
                from tokenizers import Tokenizer

                tok = Tokenizer.from_file(str(self._dir / "tokenizer.json"))
                if not hasattr(tok, "enable_truncation"):  # tokenizers >= 1.0 mengubah API
                    raise RuntimeError(
                        "Versi library tokenizers tidak didukung; pasang tokenizers==0.23.3"
                    )
                tok.enable_truncation(max_length=MAX_SEQ_LENGTH)
                pad_id = tok.token_to_id("<pad>")
                tok.enable_padding(pad_id=0 if pad_id is None else pad_id, pad_token="<pad>")
                self._text_session = text_session
                self._tokenizer = tok
            self.last_load_seconds = round(time.time() - started, 3)

    def embed_image_bytes(self, data: bytes) -> list[float]:
        pixel_values = preprocess_image(data)
        self._load()
        out = self._image_session.run(["image_embeds"], {"pixel_values": pixel_values})[0][0]
        vec = np.asarray(out, dtype=np.float32)
        norm = float(np.linalg.norm(vec))
        if norm > 0:
            vec = vec / norm
        return vec.tolist()

    def embed_texts(self, texts: Iterable[str]) -> list[list[float]]:
        items = [t if (t and t.strip()) else " " for t in (str(x) for x in texts)]
        self._load()
        encoded = self._tokenizer.encode_batch(items)
        input_ids = np.asarray([e.ids for e in encoded], dtype=np.int64)
        attention_mask = np.asarray([e.attention_mask for e in encoded], dtype=np.int64)
        with self._lock:  # sesi ONNX aman dipakai bersamaan, lock menjaga urutan batch kecil
            out = self._text_session.run(
                ["text_embeds"], {"input_ids": input_ids, "attention_mask": attention_mask}
            )[0]
        vecs = np.atleast_2d(np.asarray(out, dtype=np.float32))
        norms = np.linalg.norm(vecs, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        vecs = vecs / norms
        return [v.astype("float32").tolist() for v in vecs]

    def warm_up(self) -> None:
        self._load()


registry = OnnxRegistry()
