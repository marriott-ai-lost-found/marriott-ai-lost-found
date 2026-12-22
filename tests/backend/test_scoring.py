"""Unit test matching engine (tanpa model / jaringan). Jalankan: pytest tests/backend -q"""
from __future__ import annotations

import sys
from pathlib import Path

AI_ROOT = Path(__file__).resolve().parents[2] / "ai-service"
sys.path.insert(0, str(AI_ROOT))

import pytest  # noqa: E402

from matching.engine import (  # noqa: E402
    classify,
    combined_score,
    cosine_similarity,
    normalize_weights,
    score_candidates,
    similarity_to_percent,
)


def test_cosine_identical_and_orthogonal():
    assert cosine_similarity([1, 0, 0], [1, 0, 0]) == pytest.approx(1.0)
    assert cosine_similarity([1, 0], [0, 1]) == pytest.approx(0.0)
    assert cosine_similarity([1, 2], [2, 4]) == pytest.approx(1.0)
    assert cosine_similarity(None, [1, 0]) is None
    assert cosine_similarity([0, 0], [1, 0]) is None


def test_similarity_to_percent_clamped():
    assert similarity_to_percent(0.9234) == 92.34
    assert similarity_to_percent(-0.5) == 0.0
    assert similarity_to_percent(1.2) == 100.0
    assert similarity_to_percent(None) is None


def test_combined_formula_prd_example():
    # PRD contoh: visual 90, teks 95 -> 0.6*90 + 0.4*95 = 92
    assert combined_score(90, 95) == pytest.approx(92.0)


def test_combined_missing_modality_renormalizes():
    assert combined_score(None, 80) == pytest.approx(80.0)
    assert combined_score(70, None) == pytest.approx(70.0)
    assert combined_score(None, None) is None


def test_custom_weights_configurable():
    assert combined_score(80, 60, {"visual": 0.5, "text": 0.5}) == pytest.approx(70.0)
    assert combined_score(80, 60, {"visual": 0.8, "text": 0.2}) == pytest.approx(76.0)
    assert normalize_weights({"visual": 3, "text": 1}) == {"visual": 0.75, "text": 0.25}


def test_invalid_weights_rejected():
    with pytest.raises(ValueError):
        normalize_weights({"visual": -1, "text": 0.5})
    with pytest.raises(ValueError):
        normalize_weights({"visual": 0, "text": 0})


@pytest.mark.parametrize(
    "score,level",
    [(100, "high"), (85, "high"), (84.99, "medium"), (65, "medium"), (64.99, "low"), (0, "low"), (None, "low")],
)
def test_classification_thresholds(score, level):
    assert classify(score) == level


def test_custom_thresholds_and_ranking():
    lost = {"image_embedding": [1, 0], "text_embedding": [1, 0]}
    candidates = [
        {"id": "a", "image_embedding": [0, 1], "text_embedding": [1, 0]},  # visual 0, text 100 -> 40
        {"id": "b", "image_embedding": [1, 0], "text_embedding": [1, 0]},  # 100
        {"id": "c", "image_embedding": [1, 0], "text_embedding": [0, 1]},  # 60
    ]
    results = score_candidates(lost, candidates, thresholds={"high": 90, "medium": 50})
    assert [r["id"] for r in results] == ["b", "c", "a"]
    assert results[0]["combined_similarity"] == pytest.approx(100.0)
    assert results[1]["match_level"] == "medium"
    assert results[2]["match_level"] == "low"
    assert [r["rank"] for r in results] == [1, 2, 3]


def test_candidate_without_image_uses_text_only():
    lost = {"image_embedding": [1, 0], "text_embedding": [1, 0]}
    candidates = [{"id": "x", "image_embedding": None, "text_embedding": [1, 0]}]
    result = score_candidates(lost, candidates)[0]
    assert result["visual_similarity"] is None
    assert result["text_similarity"] == pytest.approx(100.0)
    assert result["combined_similarity"] == pytest.approx(100.0)
    assert result["match_level"] == "high"
