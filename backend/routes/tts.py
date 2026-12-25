"""Bulbul v4 Text-to-Speech route."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from sarvam_client import SarvamAPIError, text_to_speech
from schemas import TTSRequest, TTSResponse

router = APIRouter(prefix="/api/tts", tags=["tts"])


@router.post("", response_model=TTSResponse)
async def synthesize_speech(body: TTSRequest) -> TTSResponse:
    try:
        res = await text_to_speech(
            text=body.text,
            target_language_code=body.target_language_code,
            pace=body.pace,
            speaker=body.speaker,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return TTSResponse(
        audio_base64=res["audio_base64"],
        model=res["model"],
        speaker=res["speaker"],
        language_code=body.target_language_code,
    )
