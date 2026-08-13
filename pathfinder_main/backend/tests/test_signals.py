"""
tests/test_signals.py — Unit tests for signal schema validation.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from pydantic import ValidationError
from models.signals import SignalOutput, NEUTRAL_SIGNALS


class TestSignalOutput:
    def test_valid_full_signal_parses(self):
        data = {
            "Logical_Thinking": 0.8,
            "Creativity": 0.5,
            "Manual_Work": 0.2,
            "Spatial_Awareness": 0.3,
            "Biology_Interest": 0.1,
            "Problem_Solving": 0.9,
            "Communication": 0.4,
            "Math_Aptitude": 0.7,
            "Risk_Level": "high",
            "Suggested_Fields": ["CS", "AI/ML"],
            "Confidence": 0.85,
        }
        signal = SignalOutput(**data)
        assert signal.Logical_Thinking == 0.8
        assert signal.Risk_Level == "high"
        assert "CS" in signal.Suggested_Fields

    def test_values_clamped_when_out_of_range(self):
        data = {"Logical_Thinking": 1.5, "Math_Aptitude": -0.3}
        signal = SignalOutput(**data)
        assert signal.Logical_Thinking == 1.0
        assert signal.Math_Aptitude == 0.0

    def test_invalid_risk_level_raises_error(self):
        with pytest.raises(ValidationError):
            SignalOutput(Risk_Level="very_high")  # type: ignore

    def test_defaults_are_neutral(self):
        signal = SignalOutput()
        assert signal.Logical_Thinking == 0.5
        assert signal.Confidence == 0.5
        assert signal.Risk_Level == "medium"

    def test_to_dict_excludes_non_numeric(self):
        signal = SignalOutput(Risk_Level="high", Suggested_Fields=["CS"])
        d = signal.to_dict()
        assert "Risk_Level" not in d
        assert "Suggested_Fields" not in d
        assert "Confidence" not in d
        assert "Logical_Thinking" in d

    def test_confidence_clamped(self):
        signal = SignalOutput(Confidence=2.0)
        assert signal.Confidence == 1.0

    def test_neutral_signals_instance(self):
        assert NEUTRAL_SIGNALS.Logical_Thinking == 0.5
        assert NEUTRAL_SIGNALS.Confidence == 0.5


class TestRecommendationEngine:
    def test_dream_college_classification(self):
        from engines.recommendation import _classify_tier
        assert _classify_tier(20000, 100) == "Dream"

    def test_safe_college_classification(self):
        from engines.recommendation import _classify_tier
        assert _classify_tier(500, 16000) == "Safe"

    def test_moderate_college_classification(self):
        from engines.recommendation import _classify_tier
        assert _classify_tier(5000, 12000) == "Moderate"

    def test_recommend_returns_list(self):
        from engines.recommendation import recommend
        results = recommend(jee_main_rank=5000, jee_advanced_rank=None, kcet_rank=None, branch="CS")
        assert isinstance(results, list)
        assert len(results) > 0

    def test_recommend_sorted_by_tier_then_placement(self):
        from engines.recommendation import recommend
        results = recommend(jee_main_rank=2000, jee_advanced_rank=None, kcet_rank=None, branch="CS")
        tier_order = {"Dream": 0, "Moderate": 1, "Safe": 2}
        tiers = [tier_order[r.recommendation_tier] for r in results]
        assert tiers == sorted(tiers), "Results should be sorted by recommendation tier"
