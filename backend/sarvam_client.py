"""Async client wrapper for Sarvam AI REST APIs with timeouts and clean error handling."""

from __future__ import annotations

import hashlib
import json
import re
from collections import OrderedDict
from typing import Any

import httpx

from config import settings

_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)
_CACHE_MAX_SIZE = 128
_translate_cache: OrderedDict[str, dict[str, Any]] = OrderedDict()
_tts_cache: OrderedDict[str, dict[str, Any]] = OrderedDict()


def _cache_key(*parts: object) -> str:
    joined = "\x1f".join(str(p) for p in parts)
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()


def _cache_get(store: OrderedDict[str, dict[str, Any]], key: str) -> dict[str, Any] | None:
    if key in store:
        store.move_to_end(key)
        return store[key]
    return None


def _cache_set(store: OrderedDict[str, dict[str, Any]], key: str, value: dict[str, Any]) -> None:
    store[key] = value
    store.move_to_end(key)
    while len(store) > _CACHE_MAX_SIZE:
        store.popitem(last=False)


class SarvamAPIError(Exception):
    """Normalized exception for upstream Sarvam API errors."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def _auth_headers() -> dict[str, str]:
    if not settings.api_key_configured:
        raise SarvamAPIError(
            status_code=503,
            message="SARVAM_API_KEY is not configured in .env. Add your key and restart the backend.",
        )
    return {"api-subscription-key": settings.sarvam_api_key}


def _extract_error_message(resp: httpx.Response) -> str:
    try:
        data = resp.json()
        if isinstance(data, dict):
            err = data.get("error") or data.get("detail") or data.get("message")
            if isinstance(err, dict):
                return str(err.get("message") or err)
            if err:
                return str(err)
    except ValueError:
        pass
    return resp.text[:300] or f"HTTP {resp.status_code}"


def _clean_json_text(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        text = _FENCE_RE.sub("", text).strip()
    return text


async def chat_json(
    messages: list[dict[str, str]],
    json_schema: dict[str, Any],
    *,
    temperature: float = 0.4,
    max_tokens: int = 1600,
) -> dict[str, Any]:
    """Call POST /v2/chat/completions with reasoning disabled and json_object output.

    Note: sarvam-105b currently has a constrained-decoding loop bug under strict
    `json_schema` mode (emitting empty strings or whitespace until max_tokens).
    Using `json_object` with the schema embedded in the system prompt is fast,
    reliable, and produces complete multilingual outputs.
    """
    url = f"{settings.sarvam_base_url}/v2/chat/completions"
    schema_text = json.dumps(json_schema.get("schema", json_schema), ensure_ascii=False)
    enriched_messages = [dict(m) for m in messages]
    instruction = (
        "\n\nRespond ONLY with a valid JSON object strictly matching this schema "
        f"(no markdown fences, no commentary, no placeholders or empty strings):\n{schema_text}"
    )
    if enriched_messages and enriched_messages[0].get("role") == "system":
        enriched_messages[0]["content"] += instruction
    else:
        enriched_messages.insert(0, {"role": "system", "content": instruction.strip()})

    payload = {
        "model": settings.sarvam_chat_model,
        "messages": enriched_messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "reasoning_effort": "none",
        "response_format": {"type": "json_object"},
    }
    headers = {**_auth_headers(), "Content-Type": "application/json"}

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Sarvam Chat API timed out. Please retry.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Sarvam Chat API.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))

    data = resp.json()
    try:
        choice = data["choices"][0]
        finish_reason = choice.get("finish_reason")
        content = _clean_json_text(str(choice["message"]["content"] or ""))
    except (KeyError, IndexError, TypeError) as exc:
        raise SarvamAPIError(502, "Sarvam Chat API returned an unexpected payload.") from exc

    if finish_reason == "length":
        raise SarvamAPIError(
            502,
            "Sarvam Chat response was truncated before finishing JSON. Please retry.",
        )

    try:
        parsed = json.loads(content)
    except json.JSONDecodeError as exc:
        raise SarvamAPIError(
            502,
            "Sarvam Chat API returned invalid JSON. Please retry.",
        ) from exc

    if not isinstance(parsed, dict):
        raise SarvamAPIError(502, "Sarvam Chat API returned an unexpected JSON structure.")
    return parsed


async def submit_doc_parse(
    file_bytes: bytes,
    filename: str,
    content_type: str,
    *,
    language: str = "en-IN",
    doc_content_type: str = "mixed",
) -> dict[str, Any]:
    """Submit an async job to POST /doc-ai/v1/job/parse."""
    url = f"{settings.sarvam_base_url}/doc-ai/v1/job/parse"
    headers = _auth_headers()
    files = {"file": (filename, file_bytes, content_type)}
    form_data = {
        "language": language,
        "output_format": "md",  # Note: 'markdown' returns 400
        "content_type": doc_content_type,
        "auto_orient": "true",
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, files=files, data=form_data, headers=headers)
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Sarvam Document Parse timed out on upload.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Sarvam Document Parse API.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))
    return resp.json()


async def get_doc_parse_status(job_id: str) -> dict[str, Any]:
    """Poll GET /doc-ai/v1/job/{job_id}/status."""
    url = f"{settings.sarvam_base_url}/doc-ai/v1/job/{job_id}/status"
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.get(url, headers=_auth_headers())
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Timed out checking Document Parse status.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Document Parse status endpoint.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))
    return resp.json()


async def get_doc_parse_results(job_id: str) -> dict[str, Any]:
    """Fetch structured JSON from GET /doc-ai/v1/job/{job_id}/results."""
    url = f"{settings.sarvam_base_url}/doc-ai/v1/job/{job_id}/results"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(url, headers=_auth_headers())
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Timed out fetching Document Parse results.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Document Parse results endpoint.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))
    return resp.json()


async def translate_text(
    text: str,
    target_language_code: str,
    *,
    source_language_code: str = "auto",
    mode: str = "modern-colloquial",
) -> dict[str, Any]:
    """Call POST /translate using mayura:v1 (with bounded LRU caching)."""
    key = _cache_key("tr", settings.sarvam_translate_model, source_language_code, target_language_code, mode, text)
    cached = _cache_get(_translate_cache, key)
    if cached is not None:
        return cached

    url = f"{settings.sarvam_base_url}/translate"
    payload = {
        "input": text,
        "source_language_code": source_language_code,
        "target_language_code": target_language_code,
        "model": settings.sarvam_translate_model,
        "mode": mode,
    }
    headers = {**_auth_headers(), "Content-Type": "application/json"}

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Sarvam Translate API timed out.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Sarvam Translate API.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))
    result = resp.json()
    _cache_set(_translate_cache, key, result)
    return result


async def text_to_speech(
    text: str,
    target_language_code: str,
    *,
    pace: float = 1.0,
    speaker: str | None = None,
) -> dict[str, Any]:
    """Call POST /text-to-speech using Sarvam's latest TTS model (with bounded LRU caching)."""
    chosen_speaker = (speaker or settings.sarvam_tts_speaker).strip()
    key = _cache_key("tts", settings.sarvam_tts_model, chosen_speaker, target_language_code, f"{pace:.2f}", text)
    cached = _cache_get(_tts_cache, key)
    if cached is not None:
        return cached

    url = f"{settings.sarvam_base_url}/text-to-speech"
    payload = {
        "text": text,
        "target_language_code": target_language_code,
        "model": settings.sarvam_tts_model,
        "speaker": chosen_speaker,
        "pace": pace,
        "speech_sample_rate": 24000,
    }
    headers = {**_auth_headers(), "Content-Type": "application/json"}

    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
    except httpx.TimeoutException as exc:
        raise SarvamAPIError(504, "Sarvam TTS API timed out.") from exc
    except httpx.RequestError as exc:
        raise SarvamAPIError(502, "Could not reach Sarvam TTS API.") from exc

    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _extract_error_message(resp))
    data = resp.json()
    audios = data.get("audios") or []
    if not audios:
        raise SarvamAPIError(502, "Sarvam TTS API returned no audio data.")
    result = {
        "audio_base64": audios[0],
        "model": settings.sarvam_tts_model,
        "speaker": chosen_speaker,
    }
    _cache_set(_tts_cache, key, result)
    return result
