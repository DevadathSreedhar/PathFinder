"""
backend/main.py — FastAPI Application Entry Point
Production-grade: async, rate-limited, CORS-configured, structured logging.
"""
from __future__ import annotations
import json
import logging
import sys
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Optional
import re

from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from config import settings
from models.user_profile import UserProfile
from models.signals import SignalOutput
from engines.rule_engine import evaluate
from engines.recommendation import recommend, get_available_branches
from engines.question_engine import (
    select_next_question,
    should_trigger_tie_breaker,
    advance_category,
    get_questions_for_category,
    mark_layer_complete,   # ADD THIS
)
from services.ai_service import (
    extract_signals,
    generate_counsellor_response,
    summarize_reddit_insights,
    generate_tie_breaker_question,
)
from services.reddit_service import fetch_college_insights
from services.explanation import build_counselling_report, build_profile_summary


# ── Structured JSON Logging ───────────────────────────────────────────────────
class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        log_obj = {
            "timestamp": datetime.utcnow().isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if record.exc_info:
            log_obj["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_obj)


handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JsonFormatter())
logging.basicConfig(level=settings.log_level, handlers=[handler])
logger = logging.getLogger("pathfinder")


# ── In-memory session store (replace with Redis in production) ────────────────
sessions: dict[str, UserProfile] = {}


# ── Rate Limiter ──────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address)


# ── Lifespan ──────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Pathfinder API starting up")
    yield
    logger.info("Pathfinder API shutting down")


# ── FastAPI App ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="Pathfinder AI Career Counsellor",
    description="Production-grade AI counselling API for Indian engineering students",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Input Sanitization ────────────────────────────────────────────────────────
def sanitize_input(text: str, max_len: int = 2000) -> str:
    text = text.strip()[:max_len]
    # Remove null bytes and control characters
    text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', text)
    return text


# ── Request / Response Schemas ────────────────────────────────────────────────
class StartSessionResponse(BaseModel):
    session_id: str
    first_question: str
    message: str


class ChatRequest(BaseModel):
    session_id: str
    user_message: str = Field(..., max_length=2000)


class ChatResponse(BaseModel):
    session_id: str
    assistant_message: str
    next_question: Optional[str]
    branch_scores: dict[str, float]
    overall_confidence: float
    current_category: str
    is_complete: bool
    profile_summary: Optional[str] = None
    report: Optional[dict] = None


class WhatIfRequest(BaseModel):
    session_id: str
    hypothetical_rank: int = Field(..., ge=1, le=1_000_000)


class CompareRequest(BaseModel):
    college_id_a: str
    college_id_b: str


# ── Helpers ───────────────────────────────────────────────────────────────────
def _get_session(session_id: str) -> UserProfile:
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail=f"Session '{session_id}' not found. Please start a new session.")
    return sessions[session_id]


def _update_cumulative_signals(profile: UserProfile, new_signals: SignalOutput) -> None:
    """Merge new signals into cumulative profile using exponential moving average."""
    alpha = 0.4  # weight for new signals
    current = profile.cumulative_signals
    new_dict = new_signals.to_dict()
    for key, new_val in new_dict.items():
        if new_val > 0.0:
            old_val = current.get(key, settings.neutral_signal_default)
            current[key] = round(old_val * (1 - alpha) + new_val * alpha, 4)
    profile.overall_confidence = round(
        profile.overall_confidence * (1 - alpha) + new_signals.Confidence * alpha, 4
    )


def _update_branch_scores(profile: UserProfile, result) -> None:
    profile.branch_scores.CS = result.normalized_scores.get("CS", 0.0)
    profile.branch_scores.Electronics = result.normalized_scores.get("Electronics", 0.0)
    profile.branch_scores.Mechanical = result.normalized_scores.get("Mechanical", 0.0)
    profile.branch_scores.Civil = result.normalized_scores.get("Civil", 0.0)
    profile.branch_scores.Medical = result.normalized_scores.get("Medical", 0.0)


def _extract_rank(text: str) -> Optional[int]:
    """Try to parse a rank number from user text."""
    match = re.search(r'\b(\d{1,6})\b', text)
    if match:
        val = int(match.group(1))
        if 1 <= val <= 999_999:
            return val
    return None


def _extract_budget(text: str) -> Optional[float]:
    """Parse budget in lakh from user text."""
    text_lower = text.lower()
    if "2l" in text_lower or "2 l" in text_lower or "under 2" in text_lower or "2 lakh" in text_lower:
        return 2.0
    if "5l" in text_lower or "5 l" in text_lower or "5 lakh" in text_lower:
        return 5.0
    if "10" in text_lower or "above 5" in text_lower or "10+" in text_lower:
        return 15.0
    match = re.search(r'(\d+)\s*(?:lakh|l\b|lac)', text_lower)
    if match:
        return float(match.group(1))
    return None


def _detect_rejected_branches(text: str) -> list[str]:
    text_lower = text.lower()
    rejected = []
    
    # Mapping of common terms to our branches
    branch_keywords = {
        "CS": ["cs", "computer science", "cse", "coding", "software", "computers"],
        "Electronics": ["electronics", "ece", "circuit", "electrical"],
        "Mechanical": ["mechanical", "mech", "machines", "mechanicals"],
        "Civil": ["civil", "construction", "infrastructure"],
        "Medical": ["medical", "medicine", "mbbs", "doctor", "clinical", "hospital"]
    }
    
    # Match cases where a rejection word precedes the keyword (with optional words in between)
    rejection_pattern = r"\b(don't|dont|do\s+not|no|not|except|exclude|excluding|avoid|remove|reject|hate|dislike)\b"
    
    for branch, keywords in branch_keywords.items():
        for kw in keywords:
            # 1. Match rejection word followed by keyword (up to 4 words in between)
            pattern1 = rf"{rejection_pattern}\s+(?:\w+\s+){{0,4}}{re.escape(kw)}\b"
            # 2. Match keyword followed by "is not", "isn't", "is a no"
            pattern2 = rf"\b{re.escape(kw)}\b\s+(?:is\s+not|isn't|is\s+a\s+no)\b"
            
            if re.search(pattern1, text_lower) or re.search(pattern2, text_lower):
                rejected.append(branch)
                break
                
    return list(set(rejected))


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0",
        "active_sessions": len(sessions),
    }


@app.post("/session/start", response_model=StartSessionResponse)
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def start_session(request: Request):
    """Create a new counselling session and return the first question."""
    profile = UserProfile()
    sessions[profile.session_id] = profile

    first_q = select_next_question(profile)
    first_question_text = first_q["text"] if first_q else "Tell me about yourself!"

    welcome = (
        "👋 Hi! I'm Pathfinder, your AI career counsellor. I'll ask you a few questions "
        "to figure out the best engineering branch and colleges for you. Let's start!"
    )
    profile.add_message("assistant", welcome)
    profile.add_message("assistant", first_question_text)

    logger.info({"event": "session_start", "session_id": profile.session_id})
    return StartSessionResponse(
        session_id=profile.session_id,
        first_question=first_question_text,
        message=welcome,
    )


class UpdateProfileRequest(BaseModel):
    student_name: Optional[str] = None
    rank: Optional[int] = None
    jee_main_rank: Optional[int] = None
    jee_advanced_rank: Optional[int] = None
    kcet_rank: Optional[int] = None
    budget_lakh: Optional[float] = None
    preferred_location: Optional[str] = None


@app.post("/session/{session_id}/update")
async def update_profile(session_id: str, body: UpdateProfileRequest):
    profile = _get_session(session_id)
    if body.student_name is not None:
        profile.student_name = body.student_name
    if body.rank is not None:
        profile.rank = body.rank
    if body.jee_main_rank is not None:
        profile.jee_main_rank = body.jee_main_rank
    if body.jee_advanced_rank is not None:
        profile.jee_advanced_rank = body.jee_advanced_rank
    if body.kcet_rank is not None:
        profile.kcet_rank = body.kcet_rank
    if body.budget_lakh is not None:
        profile.budget_lakh = body.budget_lakh
    if body.preferred_location is not None:
        profile.preferred_location = body.preferred_location
        
    # Re-evaluate rule engine with updated profile fields
    rejected = getattr(profile, 'rejected_branches', [])
    layers_done = getattr(profile, 'layers_completed', [])
    result = evaluate(
        profile.cumulative_signals or {},
        rejected,
        is_finalized=profile.is_complete,
        layers_completed=layers_done
    )
    _update_branch_scores(profile, result)
    profile.recommended_branch = result.top_branch

    return {
        "status": "success", 
        "profile": {
            "student_name": profile.student_name,
            "rank": profile.rank,
            "jee_main_rank": profile.jee_main_rank,
            "jee_advanced_rank": profile.jee_advanced_rank,
            "kcet_rank": profile.kcet_rank,
            "budget_lakh": profile.budget_lakh,
            "preferred_location": profile.preferred_location,
            "recommended_branch": profile.recommended_branch,
            "branch_scores": profile.branch_scores.model_dump()
        }
    }


@app.post("/chat", response_model=ChatResponse)
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def chat(request: Request, body: ChatRequest):
    """Process a user message and return the next counsellor response."""
    profile = _get_session(body.session_id)
    user_text = sanitize_input(body.user_message)

    if not user_text:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    profile.add_message("user", user_text)

    CONFIRMATION_WORDS = ["yes", "correct", "proceed", "ok", "sure", "go ahead",
                          "confirm", "sounds right", "that's right", "feels right", "yeah"]
    DISAGREEMENT_WORDS = ["no", "not sure", "disagree", "wrong", "doesn't feel right",
                          "doesn't sound right", "change my mind", "not really", "actually",
                          "wait", "hmm", "nope", "i don't think"]
    user_lower = user_text.lower()

    # ── Extract contextual data if not already set ────────────────────────
    category = profile.current_category
    if profile.rank is None:
        rank = _extract_rank(user_text)
        if rank:
            profile.rank = rank
            if profile.jee_main_rank is None:
                profile.jee_main_rank = rank

    if profile.budget_lakh is None:
        budget = _extract_budget(user_text)
        if budget:
            profile.budget_lakh = budget

    if not profile.preferred_location:
        # Naive: use the first meaningful word chunk as location
        words = [w for w in user_text.split() if len(w) > 3]
        if words:
            profile.preferred_location = words[0].title()

    # ── Extract AI signals ────────────────────────────────────────────────
    last_assistant = next(
        (m.content for m in reversed(profile.messages) if m.role == "assistant"), ""
    )
    signals: SignalOutput = await extract_signals(
        user_answer=user_text,
        question_asked=last_assistant,
        conversation_context=profile.get_conversation_text(last_n=4),
    )
    _update_cumulative_signals(profile, signals)

    # ── Check for explicit branch rejection ───────────────────────────────
    newly_rejected = _detect_rejected_branches(user_text)
    if newly_rejected:
        if not hasattr(profile, 'rejected_branches') or profile.rejected_branches is None:
            profile.rejected_branches = []
        for br in newly_rejected:
            if br not in profile.rejected_branches:
                profile.rejected_branches.append(br)

    is_confirmation = profile.current_category == "CONFIRMATION"
    user_confirmed = any(
        word in user_lower for word in CONFIRMATION_WORDS
    )
    is_finalized = getattr(profile, 'is_complete', False) or (is_confirmation and user_confirmed)

    # ── Run Rule Engine ───────────────────────────────────────────────────
    rejected = getattr(profile, 'rejected_branches', [])
    layers_done = getattr(profile, 'layers_completed', [])
    result = evaluate(
        profile.cumulative_signals or signals.to_dict(),
        rejected,
        is_finalized=is_finalized,
        layers_completed=layers_done
    )

    # ── Update known signals from this extraction ─────────────────────────
    newly_detected = {
        k for k, v in signals.to_dict().items()
        if v > 0.3  # Only count signals with meaningful strength
    }
    if hasattr(profile, 'known_signals'):
        profile.known_signals.update(newly_detected)
    
    # ── Build recommendation reasons for Layer 10 ─────────────────────────
    # Top 2 signals driving the winning branch
    branch_signal_weights = settings.SIGNAL_BRANCH_MAP
    branch_contributions = {}
    for sig_name, sig_val in (profile.cumulative_signals or {}).items():
        weight = branch_signal_weights.get(sig_name, {}).get(result.top_branch, 0)
        if weight > 0 and sig_val > 0.2:
            branch_contributions[sig_name] = sig_val * weight
    top_reasons = sorted(branch_contributions, key=branch_contributions.get, reverse=True)[:2]
    
    # Map signal names to human-readable reasons
    SIGNAL_LABELS = {
        "Logical_Thinking": "your logical thinking ability",
        "Math_Aptitude": "your maths aptitude",
        "Biology_Interest": "your interest in biology",
        "Manual_Work": "your preference for hands-on work",
        "Spatial_Awareness": "your spatial awareness",
        "Problem_Solving": "your problem-solving instinct",
        "software_exposure": "your experience with coding",
        "circuit_interest": "your interest in electronics",
        "machine_systems_interest": "your interest in machines and systems",
        "structural_infrastructure_interest": "your interest in structures",
        "bio_affinity": "your affinity for biology",
        "people_orientation": "your people-first orientation",
        "caregiving_interest": "your interest in caring for people",
        "abstraction_preference": "your preference for abstract thinking",
        "hands_on_inclination": "your hands-on inclination",
        "mechanical_aptitude": "your mechanical aptitude",
        "physics_affinity": "your physics aptitude",
        "systems_thinking": "your systems thinking",
    }
    profile.branch_recommendation_reason = [
        SIGNAL_LABELS.get(r, r.replace("_", " ")) for r in top_reasons
    ]

    _update_branch_scores(profile, result)
    profile.recommended_branch = result.top_branch
    profile.risk_level = signals.Risk_Level  # type: ignore[assignment]

    # ── Advance layer or category ─────────────────────────────────────────
    current_layer = getattr(profile, 'current_layer', None)
    if current_layer and isinstance(current_layer, int) and 1 <= current_layer <= 10:
        mark_layer_complete(profile, current_layer, newly_detected)
    elif category not in profile.categories_completed:
        profile.categories_completed.append(category)
    advance_category(profile)

    # ── Check for tie-breaker ─────────────────────────────────────────────
    if should_trigger_tie_breaker(profile, result.is_tied):
        tie_q = await generate_tie_breaker_question(result.top_branch, result.second_branch)
        profile.current_category = "TIE_BREAKER"  # type: ignore[assignment]
        profile.tie_breaker_rounds += 1
        profile.add_message("assistant", tie_q)
        return ChatResponse(
            session_id=profile.session_id,
            assistant_message=tie_q,
            next_question=tie_q,
            branch_scores=result.normalized_scores,
            overall_confidence=profile.overall_confidence,
            current_category="TIE_BREAKER",
            is_complete=False,
        )

    # ── Check for Layer 10 disagreement (spec: never restart, re-open relevant layer) ──
    is_layer10 = getattr(profile, 'current_layer', None) == 10 and 10 not in getattr(profile, 'layers_completed', [])
    
    user_confirmed = any(word in user_lower for word in CONFIRMATION_WORDS)
    user_disagreed = any(word in user_lower for word in DISAGREEMENT_WORDS)

    if is_layer10 and user_disagreed:
        # Spec: re-open the most relevant layer based on what the student pushes back on
        # Heuristic: if they mention biology/health → reopen L2; hands-on → L6; experience → L7
        reopen = 5  # default: re-open L5 (people vs systems)
        if any(w in user_lower for w in ["bio", "health", "medicine", "hospital", "care", "doctor"]):
            reopen = 2
        elif any(w in user_lower for w in ["code", "software", "program", "computer", "app"]):
            reopen = 4
        elif any(w in user_lower for w in ["hands", "build", "physical", "machine", "circuit"]):
            reopen = 6
        elif any(w in user_lower for w in ["experience", "done", "tried", "worked", "volunteered"]):
            reopen = 7
        profile.disagreed_at_confirmation = True
        profile.reopen_layer = reopen
        disagreement_msg = (
            f"No problem at all — let's revisit that. "
            f"I want to make sure this fits you perfectly."
        )
        profile.add_message("assistant", disagreement_msg)
        # Now get the re-opened layer question
        reopen_q = select_next_question(
            profile,
            top_branch=result.top_branch,
            is_tied=result.is_tied,
            overall_confidence=result.confidence
        )
        reopen_text = reopen_q["text"] if isinstance(reopen_q, dict) else (reopen_q or "")
        if reopen_text:
            followup = await generate_counsellor_response(
                question=reopen_text,
                conversation_history=profile.get_conversation_text(last_n=4),
            )
            profile.add_message("assistant", followup)
            return ChatResponse(
                session_id=profile.session_id,
                assistant_message=disagreement_msg + "\n\n" + followup,
                next_question=reopen_text,
                branch_scores=result.normalized_scores,
                overall_confidence=profile.overall_confidence,
                current_category=profile.current_category,
                is_complete=False,
            )

    # Mark Layer 10 complete if confirmed or neutral response
    if is_layer10 and (user_confirmed or not user_disagreed):
        mark_layer_complete(profile, 10, set())

    # ── Check if confirmation / completion ────────────────────────────────
    is_confirmation = profile.current_category == "CONFIRMATION"

    if is_confirmation and user_confirmed and (profile.rank or profile.jee_main_rank or profile.jee_advanced_rank or profile.kcet_rank):
        # ── Generate final recommendations ────────────────────────────────
        recommendations = recommend(
            jee_main_rank=profile.jee_main_rank,
            jee_advanced_rank=profile.jee_advanced_rank,
            kcet_rank=profile.kcet_rank,
            branch=result.top_branch,
            budget_lakh=profile.budget_lakh,
            preferred_location=profile.preferred_location,
        )

        # Enrich with Reddit insights (best-effort)
        for college_rec in recommendations[:6]:  # Only enrich top 6
            try:
                raw_text = await fetch_college_insights(college_rec.name)
                if raw_text:
                    bullets = await summarize_reddit_insights(college_rec.name, raw_text)
                    college_rec.reddit_insights = bullets
            except Exception:
                pass

        report = build_counselling_report(profile, result, recommendations)
        profile.is_complete = True

        final_ranks_str = []
        if profile.jee_main_rank:
            final_ranks_str.append(f"JEE Main: {profile.jee_main_rank}")
        if profile.jee_advanced_rank:
            final_ranks_str.append(f"JEE Advanced: {profile.jee_advanced_rank}")
        if profile.kcet_rank:
            final_ranks_str.append(f"KCET: {profile.kcet_rank}")
        ranks_display = ", ".join(final_ranks_str) if final_ranks_str else f"rank {profile.rank or ''}"

        final_msg = (
            f"🎉 Here are your personalised college recommendations! "
            f"I've classified {len(recommendations)} colleges across Dream, Moderate, and Safe tiers "
            f"based on your rank ({ranks_display}) and aptitude for **{result.top_branch} Engineering**."
        )
        profile.add_message("assistant", final_msg)

        logger.info({"event": "session_complete", "session_id": profile.session_id})
        return ChatResponse(
            session_id=profile.session_id,
            assistant_message=final_msg,
            next_question=None,
            branch_scores=result.normalized_scores,
            overall_confidence=result.confidence,
            current_category="CONFIRMATION",
            is_complete=True,
            report=report,
        )

    # ── Regular flow: get next question ───────────────────────────────────
    next_q = select_next_question(
        profile,
        top_branch=result.top_branch,
        is_tied=result.is_tied,
        overall_confidence=result.confidence
    )
    profile_summary: Optional[str] = None

    if is_confirmation:
        profile_summary = build_profile_summary(profile, result)
        assistant_msg = profile_summary
    elif next_q:
        next_q_text = next_q["text"] if isinstance(next_q, dict) else (next_q or "")
        personal_context = f"Student Name: {profile.student_name or 'Student'}. "
        if profile.rank:
            personal_context += f"Rank: {profile.rank}. "
        if profile.jee_main_rank:
            personal_context += f"JEE Main Rank: {profile.jee_main_rank}. "
        if profile.jee_advanced_rank:
            personal_context += f"JEE Advanced Rank: {profile.jee_advanced_rank}. "
        if profile.kcet_rank:
            personal_context += f"KCET Rank: {profile.kcet_rank}. "
        if profile.budget_lakh:
            personal_context += f"Annual Budget: ₹{profile.budget_lakh}L/year. "
        if profile.preferred_location:
            personal_context += f"Preferred Location: {profile.preferred_location}. "
        assistant_msg = await generate_counsellor_response(
            question=next_q_text,
            conversation_history=personal_context + "\n" + profile.get_conversation_text(last_n=4),
        )
    else:
        assistant_msg = "I have everything I need! Type 'yes' to see your results."

    profile.add_message("assistant", assistant_msg)

    next_q_text = next_q["text"] if isinstance(next_q, dict) else (next_q or None)
    return ChatResponse(
        session_id=profile.session_id,
        assistant_message=assistant_msg,
        next_question=next_q_text,
        branch_scores=result.normalized_scores,
        overall_confidence=result.confidence,
        current_category=profile.current_category,
        is_complete=False,
        profile_summary=profile_summary,
    )


@app.post("/what-if")
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def what_if_simulation(request: Request, body: WhatIfRequest):
    """Simulate recommendations for a hypothetical rank."""
    profile = _get_session(body.session_id)
    branch = profile.recommended_branch or "CS"

    recommendations = recommend(
        jee_main_rank=body.hypothetical_rank,
        jee_advanced_rank=body.hypothetical_rank,
        kcet_rank=body.hypothetical_rank,
        branch=branch,
        budget_lakh=profile.budget_lakh,
        preferred_location=profile.preferred_location,
    )

    from services.explanation import build_counselling_report
    from engines.rule_engine import evaluate

    rejected = getattr(profile, 'rejected_branches', [])
    layers_done = getattr(profile, 'layers_completed', [])
    result = evaluate(
        profile.cumulative_signals or {},
        rejected,
        is_finalized=profile.is_complete,
        layers_completed=layers_done
    )
    report = build_counselling_report(profile, result, recommendations)

    return {
        "hypothetical_rank": body.hypothetical_rank,
        "colleges": report["colleges"],
        "total_colleges": report["total_colleges"],
    }


@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    """Clear a session (restart flow)."""
    if session_id in sessions:
        del sessions[session_id]
    return {"status": "cleared", "session_id": session_id}


@app.get("/session/{session_id}")
async def get_session(session_id: str):
    """Get the current session state."""
    profile = _get_session(session_id)
    return {
        "session_id": profile.session_id,
        "current_category": profile.current_category,
        "student_name": getattr(profile, 'student_name', None),
        "rank": profile.rank,
        "jee_main_rank": getattr(profile, 'jee_main_rank', None),
        "jee_advanced_rank": getattr(profile, 'jee_advanced_rank', None),
        "kcet_rank": getattr(profile, 'kcet_rank', None),
        "budget_lakh": profile.budget_lakh,
        "preferred_location": profile.preferred_location,
        "branch_scores": profile.branch_scores.model_dump(),
        "overall_confidence": profile.overall_confidence,
        "recommended_branch": profile.recommended_branch,
        "is_complete": profile.is_complete,
        "message_count": len(profile.messages),
        "rejected_branches": getattr(profile, 'rejected_branches', []),
    }


@app.get("/branches")
async def list_branches():
    return {"branches": get_available_branches()}
