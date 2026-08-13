"""
models/signals.py — AI Signal Extraction Schema
Strict Pydantic v2 validation for Claude's JSON output.
"""
from __future__ import annotations
from typing import Literal
from pydantic import BaseModel, Field, field_validator


class SignalOutput(BaseModel):
    """
    The strict JSON contract returned by the AI signal extractor.
    All float fields must be clamped to [0.0, 1.0].
    """
    Logical_Thinking: float = Field(0.5, ge=0.0, le=1.0)
    Creativity: float = Field(0.5, ge=0.0, le=1.0)
    Manual_Work: float = Field(0.5, ge=0.0, le=1.0)
    Spatial_Awareness: float = Field(0.5, ge=0.0, le=1.0)
    Biology_Interest: float = Field(0.5, ge=0.0, le=1.0)
    Problem_Solving: float = Field(0.5, ge=0.0, le=1.0)
    Communication: float = Field(0.5, ge=0.0, le=1.0)
    Math_Aptitude: float = Field(0.5, ge=0.0, le=1.0)
    
    # Layer-derived signals (extracted alongside core signals)
    hands_on_inclination: float = Field(0.0, ge=0.0, le=1.0)
    abstraction_preference: float = Field(0.0, ge=0.0, le=1.0)
    bio_affinity: float = Field(0.0, ge=0.0, le=1.0)
    people_orientation: float = Field(0.0, ge=0.0, le=1.0)
    caregiving_interest: float = Field(0.0, ge=0.0, le=1.0)
    clinical_exposure: float = Field(0.0, ge=0.0, le=1.0)
    math_affinity: float = Field(0.0, ge=0.0, le=1.0)
    physics_affinity: float = Field(0.0, ge=0.0, le=1.0)
    biology_affinity: float = Field(0.0, ge=0.0, le=1.0)
    chemistry_affinity: float = Field(0.0, ge=0.0, le=1.0)
    mechanical_aptitude: float = Field(0.0, ge=0.0, le=1.0)
    logical_abstract_reasoning: float = Field(0.0, ge=0.0, le=1.0)
    software_exposure: float = Field(0.0, ge=0.0, le=1.0)
    circuit_interest: float = Field(0.0, ge=0.0, le=1.0)
    machine_systems_interest: float = Field(0.0, ge=0.0, le=1.0)
    structural_infrastructure_interest: float = Field(0.0, ge=0.0, le=1.0)
    systems_thinking: float = Field(0.0, ge=0.0, le=1.0)
    fieldwork_preference: float = Field(0.0, ge=0.0, le=1.0)
    lab_preference: float = Field(0.0, ge=0.0, le=1.0)
    study_duration_tolerance: float = Field(0.0, ge=0.0, le=1.0)
    stress_tolerance: float = Field(0.0, ge=0.0, le=1.0)

    Risk_Level: Literal["low", "medium", "high"] = "medium"
    Suggested_Fields: list[str] = Field(default_factory=list)
    Confidence: float = Field(0.5, ge=0.0, le=1.0)

    @field_validator(
        "Logical_Thinking", "Creativity", "Manual_Work", "Spatial_Awareness",
        "Biology_Interest", "Problem_Solving", "Communication", "Math_Aptitude",
        "hands_on_inclination", "abstraction_preference", "bio_affinity", "people_orientation",
        "caregiving_interest", "clinical_exposure", "math_affinity", "physics_affinity",
        "biology_affinity", "chemistry_affinity", "mechanical_aptitude", "logical_abstract_reasoning",
        "software_exposure", "circuit_interest", "machine_systems_interest", "structural_infrastructure_interest",
        "systems_thinking", "fieldwork_preference", "lab_preference", "study_duration_tolerance",
        "stress_tolerance", "Confidence", mode="before"
    )
    @classmethod
    def clamp_float(cls, v: object) -> float:
        try:
            val = float(v)
            return max(0.0, min(1.0, val))
        except (TypeError, ValueError):
            return 0.5

    def to_dict(self) -> dict[str, float]:
        """Return all numeric signal fields for the rule engine."""
        return {k: v for k, v in self.__dict__.items()
                if isinstance(v, float) and k not in ("Confidence",)}


NEUTRAL_SIGNALS = SignalOutput()
