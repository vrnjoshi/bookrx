"""Mayura v1 translation route."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from sarvam_client import SarvamAPIError, translate_text
from schemas import TranslateRequest, TranslateResponse

router = APIRouter(prefix="/api/translate", tags=["translate"])


@router.post("", response_model=TranslateResponse)
async def translate(body: TranslateRequest) -> TranslateResponse:
    try:
        res = await translate_text(
            text=body.text,
            target_language_code=body.target_language_code,
            source_language_code=body.source_language_code,
            mode=body.mode,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return TranslateResponse(
        translated_text=str(res.get("translated_text") or ""),
        source_language_code=str(res.get("source_language_code") or body.source_language_code),
        target_language_code=body.target_language_code,
    )
