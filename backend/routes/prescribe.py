"""Reading Prescription & Best Platform Recommender route."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from sarvam_client import SarvamAPIError, chat_json
from schemas import (
    PRESCRIPTION_JSON_SCHEMA,
    SUPPORTED_LANGUAGES,
    PrescriptionRequest,
    PrescriptionResponse,
)

router = APIRouter(prefix="/api/prescribe", tags=["prescribe"])

SYSTEM_PROMPT = (
    "You are BookRx, a crisp, practical reading coach. "
    "Diagnose the user's reading blocker in 1-2 sentences, prescribe EXACTLY 2 specific real books "
    "that fit their routine and mood (keep why_it_fits to 1 concise sentence each), and recommend "
    "the SINGLE best platform/format (e.g., Libby, Kindle/Kobo, Audible/Storytel, physical paperback, or PDF/EPUB) "
    "with an honest trade_off and a format-matched retention_cue. "
    "Also write a warm, conversational 30-second audio_brief_script (under 400 characters) ready to be spoken aloud. "
    "CRITICAL: Every single JSON field must contain real, helpful, complete text. Never return placeholders, "
    "'...', or empty strings. Write strictly in the requested output language."
)


@router.post("", response_model=PrescriptionResponse)
async def create_prescription(body: PrescriptionRequest) -> PrescriptionResponse:
    lang_name = SUPPORTED_LANGUAGES[body.language]
    user_prompt = (
        f"Reader profile:\n"
        f"- Main blocker: {body.blocker}\n"
        f"- Daily time pocket: {body.daily_pocket}\n"
        f"- Budget & preferred format: {body.budget_format}\n"
        f"- Current goal / mood: {body.goal_mood}\n"
        f"- Output language: {lang_name} ({body.language}). Write all fields in {lang_name}."
    )
    try:
        data = await chat_json(
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            json_schema=PRESCRIPTION_JSON_SCHEMA,
            temperature=0.5,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return PrescriptionResponse(**data, language=body.language)
