"""Daily live smoke test across Sarvam endpoints to keep the hackathon streak active.

Usage:
    cd backend
    uv run python scripts/streak_check.py
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from config import settings
from sarvam_client import chat_json, text_to_speech, translate_text


async def main() -> None:
    if not settings.api_key_configured:
        print("ERROR: Set SARVAM_API_KEY in .env first.")
        raise SystemExit(1)

    print(f"1/3 Testing Chat ({settings.sarvam_chat_model})...")
    chat_res = await chat_json(
        messages=[{"role": "user", "content": "Reply with ok=true."}],
        json_schema={
            "name": "ping",
            "strict": True,
            "schema": {
                "type": "object",
                "properties": {"ok": {"type": "boolean"}},
                "required": ["ok"],
                "additionalProperties": False,
            },
        },
        max_tokens=64,
    )
    print("    OK:", chat_res)

    print(f"2/3 Testing Translate ({settings.sarvam_translate_model})...")
    tr_res = await translate_text("Read one page today.", "hi-IN")
    print("    OK:", tr_res.get("translated_text"))

    print(f"3/3 Testing TTS ({settings.sarvam_tts_model}, speaker={settings.sarvam_tts_speaker})...")
    tts_res = await text_to_speech("Read one page today and remember it.", "en-IN")
    print(f"    OK: received {len(tts_res['audio_base64'])} base64 chars")
    print("All live checks passed!")


if __name__ == "__main__":
    asyncio.run(main())
