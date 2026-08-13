"""
engines/question_engine.py — 10-Layer Open-Narrowing Question Selector
Follows the spec in pathfinder_question_tree.md exactly.
"""
from __future__ import annotations
import json
import os
from typing import Optional
from models.user_profile import UserProfile, CATEGORY_ORDER
from config import settings

_QUESTIONS: list[dict] | None = None


def _load_questions() -> list[dict]:
    global _QUESTIONS
    if _QUESTIONS is None:
        base = os.path.dirname(os.path.dirname(__file__))
        path = os.path.join(base, settings.questions_file)
        with open(path, encoding="utf-8") as f:
            _QUESTIONS = json.load(f)
    return _QUESTIONS


def get_question_by_id(qid: str) -> Optional[dict]:
    return next((q for q in _load_questions() if q["id"] == qid), None)


def get_questions_for_category(category: str, follow_up: bool = False) -> list[dict]:
    qs = _load_questions()
    return [q for q in qs if q["category"] == category and q.get("follow_up", False) == follow_up]


def get_layer_question(layer: int) -> Optional[dict]:
    """Return the question for a given layer number."""
    qs = _load_questions()
    return next((q for q in qs if q.get("layer") == layer), None)


def _signals_already_known(target_signals: list[str], known_signals: set[str]) -> bool:
    """Return True if ALL target signals for this layer are already known."""
    if not target_signals:
        return False
    return all(sig in known_signals for sig in target_signals)


def render_layer10_question(profile: UserProfile, top_branch: str) -> str:
    """Fill in the Layer 10 template with actual branch and reasons."""
    q = get_layer_question(10)
    if not q:
        return f"It sounds like {top_branch} fits you well. Does that feel right — or is there something that would change your mind?"
    
    reasons = profile.branch_recommendation_reason
    reason_1 = reasons[0] if len(reasons) > 0 else "your interests"
    reason_2 = reasons[1] if len(reasons) > 1 else "your aptitude"
    
    text = q["text"]
    text = text.replace("{branch}", top_branch)
    text = text.replace("{reason_1}", reason_1)
    text = text.replace("{reason_2}", reason_2)
    return text


def render_layer8_question(profile: UserProfile, top_branch: str) -> str:
    """Select the adaptive Layer 8 question template for the leading branch."""
    q = get_layer_question(8)
    if not q:
        return "What excites you more about a future career?"
    templates = q.get("templates_by_branch", {})
    return templates.get(top_branch, q["text"])


def select_next_question(
    profile: UserProfile,
    top_branch: str = "CS",
    is_tied: bool = False,
    overall_confidence: float = 0.0,
) -> Optional[dict | str]:
    """
    Determine the next question using the 10-layer open-narrowing spec.
    Returns a question dict (from questions.json), a rendered string (for adaptive layers),
    or None if conversation is complete.

    Layer order: 1–7 (skippable if signals known) → 8 (mandatory, adaptive) →
                 9 (mandatory) → 10 (mandatory, tentative confirmation) →
                 RANK → BUDGET → LOCATION → [TIE_BREAKER if tied] → CONFIRMATION
    """
    if profile.is_complete:
        return None

    layers_done = set(profile.layers_completed)
    known = profile.known_signals

    # ── If disagreement at Layer 10 → re-open specified layer ────────────────
    if profile.disagreed_at_confirmation and profile.reopen_layer:
        reopen = profile.reopen_layer
        profile.reopen_layer = None
        profile.disagreed_at_confirmation = False
        # Remove from completed so it can be asked again
        if reopen in profile.layers_completed:
            profile.layers_completed.remove(reopen)
        q = get_layer_question(reopen)
        if q:
            profile.current_layer = reopen
            return q

    # ── Layers 1–7 (open-ended, skippable) ───────────────────────────────────
    for layer_num in range(1, 8):
        if layer_num in layers_done:
            continue
        q = get_layer_question(layer_num)
        if not q:
            continue
        target = q.get("target_signals", [])
        skip_if = q.get("skip_if_signals_present", [])
        # Skip if all target signals already present from earlier answers
        if skip_if and _signals_already_known(skip_if, known):
            profile.layers_completed.append(layer_num)
            continue
        profile.current_layer = layer_num
        profile.current_category = f"LAYER_{layer_num}"  # type: ignore[assignment]
        return q

    # ── Layer 8 — mandatory adaptive deep dive ────────────────────────────────
    if 8 not in layers_done:
        profile.current_layer = 8
        profile.current_category = "LAYER_8"  # type: ignore[assignment]
        rendered = render_layer8_question(profile, top_branch)
        return {"id": "L8_adaptive", "layer": 8, "category": "LAYER_8",
                "text": rendered, "is_adaptive": True, "mandatory": True}

    # ── Layer 9 — mandatory lifestyle/values check ────────────────────────────
    if 9 not in layers_done:
        profile.current_layer = 9
        profile.current_category = "LAYER_9"  # type: ignore[assignment]
        return get_layer_question(9)

    # ── Layer 10 — tentative confirmation (only if confidence >= 85% or all 9 layers answered) ──
    if 10 not in layers_done:
        if overall_confidence >= 0.85 or len(layers_done) >= 9:
            profile.current_layer = 10
            profile.current_category = "LAYER_10"  # type: ignore[assignment]
            rendered = render_layer10_question(profile, top_branch)
            return {"id": "L10_adaptive", "layer": 10, "category": "LAYER_10",
                    "text": rendered, "is_adaptive": True, "mandatory": True}
        else:
            # Postpone Layer 10 because confidence is low, and try to ask any uncompleted layers (1-7) that were skipped
            for layer_num in range(1, 8):
                if layer_num not in layers_done:
                    profile.current_layer = layer_num
                    profile.current_category = f"LAYER_{layer_num}"  # type: ignore[assignment]
                    return get_layer_question(layer_num)

    # ── Post-layer data collection: RANK, BUDGET, LOCATION ───────────────────
    if "RANK" not in profile.categories_completed:
        profile.current_category = "RANK"  # type: ignore[assignment]
        qs = get_questions_for_category("RANK", follow_up=False)
        return qs[0] if qs else None

    if "BUDGET" not in profile.categories_completed:
        profile.current_category = "BUDGET"  # type: ignore[assignment]
        qs = get_questions_for_category("BUDGET", follow_up=False)
        return qs[0] if qs else None

    if "LOCATION" not in profile.categories_completed:
        profile.current_category = "LOCATION"  # type: ignore[assignment]
        qs = get_questions_for_category("LOCATION", follow_up=False)
        return qs[0] if qs else None

    # ── Tie-breaker if still tied after all layers ────────────────────────────
    if is_tied and profile.tie_breaker_rounds < settings.max_tie_breaker_rounds:
        if "TIE_BREAKER" not in profile.categories_completed:
            profile.current_category = "TIE_BREAKER"  # type: ignore[assignment]
            qs = get_questions_for_category("TIE_BREAKER", follow_up=False)
            return qs[0] if qs else None

    # ── Final confirmation ────────────────────────────────────────────────────
    profile.current_category = "CONFIRMATION"  # type: ignore[assignment]
    qs = get_questions_for_category("CONFIRMATION", follow_up=False)
    return qs[0] if qs else None


def mark_layer_complete(profile: UserProfile, layer_num: int, detected_signals: set[str]) -> None:
    """Mark a numbered layer as done and accumulate known signals."""
    if layer_num not in profile.layers_completed:
        profile.layers_completed.append(layer_num)
    profile.known_signals.update(detected_signals)


def advance_category(profile: UserProfile) -> None:
    """Move to the next category in the post-layer data collection sequence."""
    cat = profile.current_category
    if cat not in profile.categories_completed:
        profile.categories_completed.append(cat)


def should_trigger_tie_breaker(profile: UserProfile, is_tied: bool) -> bool:
    return (
        is_tied
        and profile.tie_breaker_rounds < settings.max_tie_breaker_rounds
        and "TIE_BREAKER" not in profile.categories_completed
    )
