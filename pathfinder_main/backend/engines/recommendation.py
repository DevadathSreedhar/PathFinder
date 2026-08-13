"""
engines/recommendation.py — College Tier Classifier
Classifies colleges into Dream / Moderate / Safe tiers based on student rank.
"""
from __future__ import annotations
import json
import os
from typing import Optional
from models.college import College, CollegeRecommendation, RecommendationTier
from config import settings


_COLLEGES: list[College] | None = None


def _load_colleges() -> list[College]:
    global _COLLEGES
    if _COLLEGES is None:
        base = os.path.dirname(os.path.dirname(__file__))
        path = os.path.join(base, settings.colleges_file)
        with open(path, encoding="utf-8") as f:
            raw = json.load(f)
        _COLLEGES = [College(**c) for c in raw]
    return _COLLEGES


def _classify_tier(student_rank: int, cutoff_rank: int) -> RecommendationTier:
    """
    Classify a college relative to a student's rank.

    Dream:    0 <= gap < 5000 (competitive, tight squeeze)
    Moderate: 5000 <= gap < 15000
    Safe:     gap >= 15000
    Where gap = cutoff_rank - student_rank.
    If gap < 0 (i.e. cutoff_rank < student_rank), we categorize as Dream for backwards compatibility/tests,
    although normally strict cutoff matching will filter these out.
    """
    gap = cutoff_rank - student_rank

    if gap < 5000:
        return "Dream"
    elif gap < 15000:
        return "Moderate"
    else:
        return "Safe"


def recommend(
    jee_main_rank: Optional[int],
    jee_advanced_rank: Optional[int],
    kcet_rank: Optional[int],
    branch: str,
    budget_lakh: Optional[float] = None,
    preferred_location: Optional[str] = None,
    max_results_per_tier: int = 5,
) -> list[CollegeRecommendation]:
    """
    Return ranked college recommendations for a student.

    Filters by:
    - Branch match
    - Budget with a 1.5 Lakh buffer (if provided)
    - Location preference (if provided)
    - Multi-exam rank logic and cutoff check
    """
    colleges = _load_colleges()

    # Filter by branch
    branch_colleges = [c for c in colleges if c.branch.lower() == branch.lower()]

    # Filter by budget with 1.5 Lakh buffer
    if budget_lakh is not None:
        branch_colleges = [
            c for c in branch_colleges if c.annual_fees / 100_000 <= (budget_lakh + 1.5)
        ]

    # Filter by location preference (partial match, case-insensitive)
    if preferred_location:
        loc_lower = preferred_location.lower()
        location_filtered = [
            c for c in branch_colleges
            if loc_lower in c.location.lower() or c.location.lower() in loc_lower
        ]
        # Fall back to all if filter is too restrictive
        if location_filtered:
            branch_colleges = location_filtered

    recommendations: list[CollegeRecommendation] = []
    for college in branch_colleges:
        name_lower = college.name.lower()
        loc_lower = college.location.lower()
        branch_lower = college.branch.lower()

        # Determine student applicable rank
        applicable_rank = None
        if "iit" in name_lower:
            applicable_rank = jee_advanced_rank
        elif loc_lower == "karnataka":
            applicable_rank = kcet_rank if kcet_rank is not None else jee_main_rank
        elif branch_lower == "medical":
            applicable_rank = kcet_rank if kcet_rank is not None else jee_main_rank
        else:
            applicable_rank = jee_main_rank

        # If rank is missing, skip
        if applicable_rank is None:
            continue

        # Enforce strict cutoff matching (cutoff_rank must be >= student_applicable_rank)
        if college.cutoff_rank < applicable_rank:
            continue

        tier = _classify_tier(applicable_rank, college.cutoff_rank)
        rank_gap = college.cutoff_rank - applicable_rank
        rec = CollegeRecommendation(
            **college.model_dump(),
            recommendation_tier=tier,
            rank_gap=rank_gap,
        )
        recommendations.append(rec)

    # Sort within tiers: placement DESC, fees ASC
    def sort_key(r: CollegeRecommendation) -> tuple:
        tier_order = {"Dream": 0, "Moderate": 1, "Safe": 2}
        return (tier_order[r.recommendation_tier], -r.placement_avg, r.annual_fees)

    recommendations.sort(key=sort_key)

    # Cap per tier
    result: list[CollegeRecommendation] = []
    tier_counts: dict[str, int] = {"Dream": 0, "Moderate": 0, "Safe": 0}
    for rec in recommendations:
        t = rec.recommendation_tier
        if tier_counts[t] < max_results_per_tier:
            result.append(rec)
            tier_counts[t] += 1

    return result


def get_available_branches() -> list[str]:
    colleges = _load_colleges()
    return sorted(set(c.branch for c in colleges))
