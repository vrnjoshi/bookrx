"""Active-recall takeaway generation and Feynman teach-back grading routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from sarvam_client import SarvamAPIError, chat_json
from schemas import (
    GRADE_JSON_SCHEMA,
    QUIZ_JSON_SCHEMA,
    SUPPORTED_LANGUAGES,
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizGradeRequest,
    QuizGradeResponse,
)

router = APIRouter(prefix="/api/quiz", tags=["quiz"])

QUIZ_SYSTEM_PROMPT = (
    "You are BookRx, a memory retention coach. Given a book excerpt (which may include "
    "underlines or margin notes), extract EXACTLY 3 sharp key takeaways (1 concise sentence each), "
    "create EXACTLY 2 Feynman-style active-recall questions (asking the reader to explain a concept "
    "in their own words, with a short hint and a complete 1-2 sentence model_answer), and write a natural "
    "30-second spoken audio_recap_script (under 450 characters) suited for passive commute review. "
    "CRITICAL: Every field must be real, complete text. Never output placeholders, '...', or empty strings. "
    "Write strictly in the requested output language."
)

GRADE_SYSTEM_PROMPT = (
    "You are BookRx grading a reader's Feynman teach-back answer. Score 0 to 100 based on "
    "conceptual accuracy and clarity (not exact wording). Give a short verdict "
    "(e.g., 'Strong recall', 'Partial recall', 'Needs another pass'), encouraging 1-2 sentence "
    "feedback, and name the single most important missing_concept (or 'None — nailed it'). "
    "Never return empty strings or placeholders."
)


@router.post("/generate", response_model=QuizGenerateResponse)
async def generate_quiz(body: QuizGenerateRequest) -> QuizGenerateResponse:
    lang_name = SUPPORTED_LANGUAGES[body.language]
    excerpt = body.source_text.strip()
    if len(excerpt) > 16000:
        excerpt = excerpt[:16000] + "\n\n[Excerpt trimmed to first 16,000 characters for recall quiz.]"
    user_prompt = (
        f"Book / source: {body.book_title}\n"
        f"Output language: {lang_name} ({body.language}). Write all fields in {lang_name}.\n\n"
        f"Excerpt:\n{excerpt}"
    )
    try:
        data = await chat_json(
            messages=[
                {"role": "system", "content": QUIZ_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            json_schema=QUIZ_JSON_SCHEMA,
            temperature=0.35,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return QuizGenerateResponse(**data)


@router.post("/grade", response_model=QuizGradeResponse)
async def grade_answer(body: QuizGradeRequest) -> QuizGradeResponse:
    user_prompt = (
        f"Question: {body.question}\n"
        f"Reference answer: {body.model_answer}\n"
        f"Reader's explanation: {body.user_answer}"
    )
    try:
        data = await chat_json(
            messages=[
                {"role": "system", "content": GRADE_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            json_schema=GRADE_JSON_SCHEMA,
            temperature=0.2,
            max_tokens=500,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    # Clamp score safely into [0, 100]
    data["score"] = max(0, min(100, int(data["score"])))
    return QuizGradeResponse(**data)
