"""Document Parse (Sarvam Vision) upload and polling routes."""

from __future__ import annotations

import re
from typing import Any

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from config import settings
from sarvam_client import (
    SarvamAPIError,
    get_doc_parse_results,
    get_doc_parse_status,
    submit_doc_parse,
)
from schemas import ParseJobCreated, ParseJobStatus

router = APIRouter(prefix="/api/parse", tags=["parse"])

_JOB_ID_RE = re.compile(r"^[A-Za-z0-9_-]{4,128}$")
_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")
_TERMINAL_OK = {"completed", "partially_completed"}
_TERMINAL_ERR = {"failed", "rejected", "cancelled"}


def _sanitize_filename(raw: str | None) -> str:
    name = (raw or "document.pdf").rsplit("/", 1)[-1].rsplit("\\", 1)[-1]
    cleaned = _SAFE_FILENAME_RE.sub("_", name)[:100]
    return cleaned or "document.pdf"


def _flatten_parsed_text(payload: Any) -> str:
    """Best-effort extraction of readable text from Doc AI JSON results."""
    chunks: list[str] = []

    def walk(node: Any) -> None:
        if isinstance(node, str):
            s = node.strip()
            if s:
                chunks.append(s)
        elif isinstance(node, list):
            for item in node:
                walk(item)
        elif isinstance(node, dict):
            for key in ("markdown", "md", "text", "content", "extracted_text"):
                val = node.get(key)
                if isinstance(val, str) and val.strip():
                    chunks.append(val.strip())
                    return
            for key in ("pages", "blocks", "elements", "results", "data", "documents"):
                if key in node:
                    walk(node[key])

    walk(payload)
    # Deduplicate while preserving order
    seen: set[str] = set()
    unique: list[str] = []
    for c in chunks:
        if c not in seen:
            seen.add(c)
            unique.append(c)
    return "\n\n".join(unique).strip()


@router.post("", response_model=ParseJobCreated)
async def upload_for_parse(
    file: UploadFile = File(...),
    language: str = Form(default="en-IN"),
    doc_content_type: str = Form(default="mixed"),
) -> ParseJobCreated:
    if file.content_type not in settings.allowed_upload_types:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload a PDF, PNG, JPEG, or WebP image.",
        )
    if doc_content_type not in {"printed", "handwritten", "mixed"}:
        doc_content_type = "mixed"

    file_bytes = await file.read(settings.max_upload_bytes + 1)
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(file_bytes) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit.")

    safe_name = _sanitize_filename(file.filename)
    try:
        res = await submit_doc_parse(
            file_bytes=file_bytes,
            filename=safe_name,
            content_type=file.content_type,
            language=language,
            doc_content_type=doc_content_type,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    job_id = str(res.get("job_id") or "")
    if not job_id:
        raise HTTPException(status_code=502, detail="Document Parse did not return a job_id.")
    return ParseJobCreated(job_id=job_id, status=str(res.get("status") or "pending"))


@router.get("/{job_id}", response_model=ParseJobStatus)
async def poll_parse_job(job_id: str) -> ParseJobStatus:
    if not _JOB_ID_RE.match(job_id):
        raise HTTPException(status_code=400, detail="Invalid job_id format.")

    try:
        status_res = await get_doc_parse_status(job_id)
        status = str(status_res.get("status") or "running").lower()

        if status in _TERMINAL_OK:
            results = await get_doc_parse_results(job_id)
            extracted = _flatten_parsed_text(results)
            return ParseJobStatus(
                job_id=job_id,
                status=status,
                extracted_text=extracted or None,
                error=None if extracted else "Parse completed, but no text was extracted.",
            )
        if status in _TERMINAL_ERR:
            return ParseJobStatus(
                job_id=job_id,
                status=status,
                error=str(status_res.get("error") or f"Job ended with status '{status}'."),
            )
        return ParseJobStatus(job_id=job_id, status=status)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
