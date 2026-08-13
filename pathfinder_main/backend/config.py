"""
Pathfinder — Central Configuration
All thresholds, limits, and settings live here. No magic numbers in engine code.
"""
from __future__ import annotations
import os
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── App ──────────────────────────────────────────────────────────────────
    app_env: str = "development"
    secret_key: str = "dev-secret-key-change-in-production"
    backend_port: int = 8000
    frontend_url: str = "http://localhost:5173"
    log_level: str = "INFO"

    # ── Groq ────────────────────────────────────────────────────────────────
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    groq_max_tokens: int = 1024
    groq_temperature: float = 0.3

    # ── Reddit ───────────────────────────────────────────────────────────────
    reddit_client_id: str = ""
    reddit_client_secret: str = ""
    reddit_user_agent: str = "Pathfinder/1.0"

    # ── Serper ───────────────────────────────────────────────────────────────
    serper_api_key: str = ""

    # ── Redis ────────────────────────────────────────────────────────────────
    redis_url: str = "redis://localhost:6379/0"
    reddit_cache_ttl_seconds: int = 86_400  # 24 hours

    # ── Database ─────────────────────────────────────────────────────────────
    database_url: str = "sqlite+aiosqlite:///./pathfinder.db"

    # ── Rate Limiting ────────────────────────────────────────────────────────
    rate_limit_per_minute: int = 20

    # ── Rule Engine Thresholds ───────────────────────────────────────────────
    confidence_threshold: float = 0.65
    tie_threshold: float = 0.10
    max_tie_breaker_rounds: int = 2
    MIN_QUESTIONS: int = 7          # Minimum layers answered before recommendation allowed
    CONFIDENCE_GAP: float = 0.25   # Gap required between top-2 branches to skip L8
    MANDATORY_LAYERS: set = {8, 9, 10}  # These layers are never skipped

    # ── Recommendation Engine ────────────────────────────────────────────────
    dream_rank_gap: int = 10_000               # Cutoff better than rank by this much → Dream
    moderate_rank_gap: int = 5_000             # Within ±5k → Moderate

    # ── Signal Extraction ────────────────────────────────────────────────────
    signal_retry_attempts: int = 1             # Retry once on parse failure
    neutral_signal_default: float = 0.5

    # ── Question Engine ──────────────────────────────────────────────────────
    questions_file: str = "data/questions.json"
    colleges_file: str = "data/colleges.json"
    max_questions_per_category: int = 2

    # ── Branch Weights ───────────────────────────────────────────────────────
    # Signal names must EXACTLY match what Groq returns in SIGNAL_EXTRACTION_SYSTEM
    SIGNAL_BRANCH_MAP: dict = {
        # Groq signals → branch weights
        "Logical_Thinking":    {"CS": 2.5, "Electronics": 1.5, "Medical": -1.0},
        "Creativity":          {"CS": 1.0, "Civil": 2.0, "Mechanical": 1.5},
        "Manual_Work":         {"Mechanical": 2.5, "Civil": 2.0, "Electronics": 2.0, "CS": -1.0},
        "Spatial_Awareness":   {"Civil": 2.5, "Mechanical": 1.5},
        "Biology_Interest":    {"Medical": 4.0, "CS": -1.0, "Electronics": -1.0},
        "Problem_Solving":     {"CS": 2.0, "Electronics": 2.0, "Mechanical": 1.0},
        "Communication":       {"Medical": 3.0, "Civil": 1.0, "CS": 0.5},
        "Math_Aptitude":       {"CS": 1.5, "Electronics": 2.0, "Mechanical": 1.5},
        # Extra layer-derived signals (injected by question_engine after layer processing)
        "hands_on_inclination":               {"Mechanical": 3.0, "Civil": 2.0, "Electronics": 2.0, "CS": -1.0},
        "abstraction_preference":             {"CS": 3.0, "Electronics": 1.0, "Mechanical": -1.0, "Civil": -1.0},
        "bio_affinity":                       {"Medical": 4.0, "CS": -1.0},
        "people_orientation":                 {"Medical": 3.0, "CS": -1.0, "Electronics": -1.0, "Mechanical": -1.0},
        "caregiving_interest":                {"Medical": 4.0, "CS": -1.0},
        "clinical_exposure":                  {"Medical": 3.0},
        "math_affinity":                      {"CS": 2.0, "Electronics": 1.0, "Mechanical": 1.0, "Civil": 1.0},
        "physics_affinity":                   {"Electronics": 2.0, "Mechanical": 2.0, "Civil": 1.0, "CS": 1.0},
        "biology_affinity":                   {"Medical": 3.0, "CS": -1.0},
        "chemistry_affinity":                 {"Medical": 2.0},
        "mechanical_aptitude":                {"Mechanical": 3.0, "Civil": 1.0},
        "logical_abstract_reasoning":         {"CS": 3.0, "Electronics": 1.0},
        "software_exposure":                  {"CS": 3.0, "Electronics": 1.0},
        "circuit_interest":                   {"Electronics": 3.0},
        "machine_systems_interest":           {"Mechanical": 3.0, "Electronics": 1.0},
        "structural_infrastructure_interest": {"Civil": 3.0},
        "systems_thinking":                   {"CS": 2.0, "Electronics": 2.0, "Mechanical": 1.0, "Civil": 1.0},
        "fieldwork_preference":               {"Civil": 3.0, "Mechanical": 1.0, "Medical": 1.0},
        "lab_preference":                     {"Electronics": 1.0, "Mechanical": 2.0, "Medical": 2.0},
        "study_duration_tolerance":           {"Medical": 2.0},
        "stress_tolerance":                   {"Medical": 2.0},
    }


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
