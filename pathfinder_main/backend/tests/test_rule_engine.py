"""
tests/test_rule_engine.py — Unit tests for the deterministic rule engine.
Run with: pytest tests/
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from engines.rule_engine import (
    compute_branch_scores,
    normalize_scores,
    detect_tie,
    compute_confidence,
    evaluate,
    ALL_BRANCHES,
)


class TestComputeBranchScores:
    def test_pure_logical_thinker_favours_cs(self):
        signals = {
            "Logical_Thinking": 1.0, "Creativity": 0.0, "Manual_Work": 0.0,
            "Spatial_Awareness": 0.0, "Biology_Interest": 0.0, "Problem_Solving": 0.0,
            "Communication": 0.0, "Math_Aptitude": 0.0,
        }
        scores = compute_branch_scores(signals)
        assert scores["CS"] > scores["Electronics"]
        assert scores["CS"] > scores["Mechanical"]
        assert scores["CS"] > scores["Civil"]

    def test_biology_interest_only_gives_medical(self):
        signals = {
            "Logical_Thinking": 0.0, "Creativity": 0.0, "Manual_Work": 0.0,
            "Spatial_Awareness": 0.0, "Biology_Interest": 1.0, "Problem_Solving": 0.0,
            "Communication": 0.0, "Math_Aptitude": 0.0,
        }
        scores = compute_branch_scores(signals)
        assert scores["Medical"] > 0.0
        assert scores["CS"] == -1.0

    def test_zero_signals_gives_zero_scores(self):
        signals = {k: 0.0 for k in [
            "Logical_Thinking", "Creativity", "Manual_Work", "Spatial_Awareness",
            "Biology_Interest", "Problem_Solving", "Communication", "Math_Aptitude"
        ]}
        scores = compute_branch_scores(signals)
        assert all(v == 0.0 for v in scores.values())

    def test_all_branches_present_in_output(self):
        signals = {"Logical_Thinking": 0.5}
        scores = compute_branch_scores(signals)
        for branch in ALL_BRANCHES:
            assert branch in scores

    def test_manual_work_favours_mechanical(self):
        signals = {
            "Logical_Thinking": 0.0, "Creativity": 0.0, "Manual_Work": 1.0,
            "Spatial_Awareness": 0.0, "Biology_Interest": 0.0, "Problem_Solving": 0.0,
            "Communication": 0.0, "Math_Aptitude": 0.0,
        }
        scores = compute_branch_scores(signals)
        assert scores["Mechanical"] > scores["CS"]


class TestNormalize:
    def test_normalized_scores_bounded_0_1(self):
        signals = {"Logical_Thinking": 1.0, "Problem_Solving": 1.0, "Math_Aptitude": 1.0}
        raw = compute_branch_scores(signals)
        normalized = normalize_scores(raw)
        for branch, val in normalized.items():
            assert -1.0 <= val <= 1.0, f"{branch} score {val} out of bounds"

    def test_max_cs_signal_gives_cs_score_1(self):
        """Max CS signals should yield normalized CS score = 1.0."""
        signals = {k: 1.0 for k in [
            "Logical_Thinking", "Creativity", "Problem_Solving", "Communication", "Math_Aptitude",
            "abstraction_preference", "math_affinity", "physics_affinity", 
            "logical_abstract_reasoning", "software_exposure", "systems_thinking"
        ]}
        signals.update({"Manual_Work": 0.0, "Spatial_Awareness": 0.0, "Biology_Interest": 0.0})
        raw = compute_branch_scores(signals)
        normalized = normalize_scores(raw)
        assert normalized["CS"] == pytest.approx(1.0, abs=0.01)


class TestDetectTie:
    def test_very_close_scores_triggers_tie(self):
        scores = {"CS": 0.80, "Electronics": 0.78, "Mechanical": 0.40, "Civil": 0.20, "Medical": 0.10}
        top, second, gap, is_tied = detect_tie(scores, threshold=0.15)
        assert is_tied
        assert top == "CS"
        assert second == "Electronics"

    def test_large_gap_no_tie(self):
        scores = {"CS": 0.90, "Electronics": 0.40, "Mechanical": 0.30, "Civil": 0.20, "Medical": 0.05}
        top, second, gap, is_tied = detect_tie(scores, threshold=0.15)
        assert not is_tied
        assert top == "CS"

    def test_equal_scores_is_tie(self):
        scores = {"CS": 0.60, "Electronics": 0.60, "Mechanical": 0.30, "Civil": 0.20, "Medical": 0.10}
        _, _, _, is_tied = detect_tie(scores, threshold=0.15)
        assert is_tied


class TestEvaluate:
    def test_full_pipeline_returns_score_result(self):
        signals = {
            "Logical_Thinking": 0.9, "Creativity": 0.3, "Manual_Work": 0.1,
            "Spatial_Awareness": 0.1, "Biology_Interest": 0.0, "Problem_Solving": 0.8,
            "Communication": 0.4, "Math_Aptitude": 0.9,
        }
        result = evaluate(signals)
        assert result.top_branch == "CS"
        assert 0.0 <= result.confidence <= 1.0
        assert isinstance(result.explanation, str)
        assert len(result.explanation) > 0

    def test_empty_signals_returns_valid_result(self):
        result = evaluate({})
        assert result.top_branch in ALL_BRANCHES

    def test_confidence_in_range(self):
        signals = {"Logical_Thinking": 0.7, "Math_Aptitude": 0.6}
        result = evaluate(signals)
        assert 0.0 <= result.confidence <= 1.0


class TestRejectedBranches:
    def test_rejected_branch_is_not_recommended(self):
        signals = {
            "Logical_Thinking": 1.0, "Math_Aptitude": 1.0, "abstraction_preference": 1.0,
            "logical_abstract_reasoning": 1.0, "software_exposure": 1.0
        }
        # Normal evaluation favors CS
        normal_res = evaluate(signals)
        assert normal_res.top_branch == "CS"

        # Evaluation with CS rejected should favor another branch and set CS score to 0.0
        res = evaluate(signals, rejected_branches=["CS"])
        assert res.top_branch != "CS"
        assert res.normalized_scores["CS"] == 0.0


class TestConfidenceScaling:
    def test_confidence_finalized_above_95(self):
        signals = {"Logical_Thinking": 0.8}
        res = evaluate(signals, is_finalized=True)
        assert res.confidence > 0.95

    def test_confidence_scaling_with_layers(self):
        signals = {"Logical_Thinking": 0.8}
        res_few = evaluate(signals, layers_completed=[1, 2])
        res_many = evaluate(signals, layers_completed=[1, 2, 3, 4, 5, 6, 7])
        assert res_many.confidence >= 0.85
        assert res_many.confidence > res_few.confidence
