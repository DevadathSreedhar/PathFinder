"""
tests/test_question_engine.py — Unit tests for the dynamic question selector.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from engines.question_engine import (
    select_next_question,
    should_trigger_tie_breaker,
    advance_category,
    get_questions_for_category
)
from models.user_profile import UserProfile
from config import settings


class TestQuestionEngine:

    def test_advance_category_changes_category(self):
        profile = UserProfile()
        profile.current_category = "RANK"
        advance_category(profile)
        assert "RANK" in profile.categories_completed

    def test_should_trigger_tie_breaker_logic(self):
        profile = UserProfile()
        
        # Scenario 1: Tied, no rounds used, tie breaker not in completed
        assert should_trigger_tie_breaker(profile, is_tied=True) is True
        
        # Scenario 2: Not tied
        assert should_trigger_tie_breaker(profile, is_tied=False) is False
        
        # Scenario 3: Tied, but max rounds reached
        profile.tie_breaker_rounds = settings.max_tie_breaker_rounds
        assert should_trigger_tie_breaker(profile, is_tied=True) is False
        
        # Scenario 4: Tied, but TIE_BREAKER already completed
        profile.tie_breaker_rounds = 0
        profile.categories_completed.append("TIE_BREAKER")
        assert should_trigger_tie_breaker(profile, is_tied=True) is False

    def test_select_next_question_returns_none_if_complete(self):
        profile = UserProfile()
        profile.is_complete = True
        q = select_next_question(profile)
        assert q is None

    def test_get_questions_for_category(self):
        qs = get_questions_for_category("LAYER_1", follow_up=False)
        assert len(qs) > 0
        for q in qs:
            assert q["category"] == "LAYER_1"
