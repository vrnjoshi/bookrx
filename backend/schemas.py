"""Pydantic v2 request/response models and JSON Schemas for Sarvam structured outputs."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

LanguageCode = Literal[
    "en-IN",
    "hi-IN",
    "bn-IN",
    "ta-IN",
    "te-IN",
    "gu-IN",
    "kn-IN",
    "ml-IN",
    "mr-IN",
    "pa-IN",
    "od-IN",
]

SUPPORTED_LANGUAGES: dict[str, str] = {
    "en-IN": "English (India)",
    "hi-IN": "Hindi",
    "bn-IN": "Bengali",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
    "gu-IN": "Gujarati",
    "kn-IN": "Kannada",
    "ml-IN": "Malayalam",
    "mr-IN": "Marathi",
    "pa-IN": "Punjabi",
    "od-IN": "Odia",
}


# ─── Prescription ────────────────────────────────────────────────────────────

class PrescriptionRequest(BaseModel):
    blocker: str = Field(..., min_length=3, max_length=200)
    daily_pocket: str = Field(..., min_length=3, max_length=120)
    budget_format: str = Field(..., min_length=3, max_length=120)
    goal_mood: str = Field(..., min_length=3, max_length=200)
    language: LanguageCode = "en-IN"


class BookMatch(BaseModel):
    title: str
    author: str
    why_it_fits: str
    dosage: str
    habit_trigger: str


class PlatformRecommendation(BaseModel):
    platform_name: str
    format: str
    rationale: str
    trade_off: str
    retention_cue: str


class PrescriptionResponse(BaseModel):
    diagnosis_summary: str
    books: list[BookMatch]
    best_platform: PlatformRecommendation
    audio_brief_script: str
    language: LanguageCode


PRESCRIPTION_JSON_SCHEMA = {
    "name": "reading_prescription",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "diagnosis_summary": {"type": "string"},
            "books": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "author": {"type": "string"},
                        "why_it_fits": {"type": "string"},
                        "dosage": {"type": "string"},
                        "habit_trigger": {"type": "string"},
                    },
                    "required": ["title", "author", "why_it_fits", "dosage", "habit_trigger"],
                    "additionalProperties": False,
                },
            },
            "best_platform": {
                "type": "object",
                "properties": {
                    "platform_name": {"type": "string"},
                    "format": {"type": "string"},
                    "rationale": {"type": "string"},
                    "trade_off": {"type": "string"},
                    "retention_cue": {"type": "string"},
                },
                "required": [
                    "platform_name",
                    "format",
                    "rationale",
                    "trade_off",
                    "retention_cue",
                ],
                "additionalProperties": False,
            },
            "audio_brief_script": {"type": "string"},
        },
        "required": ["diagnosis_summary", "books", "best_platform", "audio_brief_script"],
        "additionalProperties": False,
    },
}


# ─── Document Parse ──────────────────────────────────────────────────────────

class ParseJobCreated(BaseModel):
    job_id: str
    status: str


class ParseJobStatus(BaseModel):
    job_id: str
    status: str
    extracted_text: str | None = None
    error: str | None = None


# ─── Quiz / Retention ────────────────────────────────────────────────────────

class QuizGenerateRequest(BaseModel):
    source_text: str = Field(..., min_length=30, max_length=200000)
    book_title: str = Field(default="Uploaded Excerpt", max_length=150)
    language: LanguageCode = "en-IN"


class RecallQuestion(BaseModel):
    id: str
    prompt: str
    hint: str
    model_answer: str


class QuizGenerateResponse(BaseModel):
    takeaways: list[str]
    questions: list[RecallQuestion]
    audio_recap_script: str


QUIZ_JSON_SCHEMA = {
    "name": "retention_quiz",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "takeaways": {"type": "array", "items": {"type": "string"}},
            "questions": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "prompt": {"type": "string"},
                        "hint": {"type": "string"},
                        "model_answer": {"type": "string"},
                    },
                    "required": ["id", "prompt", "hint", "model_answer"],
                    "additionalProperties": False,
                },
            },
            "audio_recap_script": {"type": "string"},
        },
        "required": ["takeaways", "questions", "audio_recap_script"],
        "additionalProperties": False,
    },
}


class QuizGradeRequest(BaseModel):
    question: str = Field(..., min_length=5, max_length=500)
    model_answer: str = Field(..., min_length=5, max_length=1000)
    user_answer: str = Field(..., min_length=3, max_length=1500)


class QuizGradeResponse(BaseModel):
    score: int = Field(..., ge=0, le=100)
    verdict: str
    feedback: str
    missing_concept: str


GRADE_JSON_SCHEMA = {
    "name": "feynman_grade",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "score": {"type": "integer"},
            "verdict": {"type": "string"},
            "feedback": {"type": "string"},
            "missing_concept": {"type": "string"},
        },
        "required": ["score", "verdict", "feedback", "missing_concept"],
        "additionalProperties": False,
    },
}


# ─── Translate ───────────────────────────────────────────────────────────────

class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    source_language_code: str = "auto"
    target_language_code: LanguageCode
    mode: Literal["formal", "modern-colloquial", "classic-colloquial", "code-mixed"] = (
        "modern-colloquial"
    )


class TranslateResponse(BaseModel):
    translated_text: str
    source_language_code: str
    target_language_code: LanguageCode


# ─── Text-to-Speech ──────────────────────────────────────────────────────────

class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2500)
    target_language_code: LanguageCode = "en-IN"
    pace: float = Field(default=1.0, ge=0.5, le=2.0)
    speaker: str | None = Field(default=None, max_length=80)


class TTSResponse(BaseModel):
    audio_base64: str
    model: str
    speaker: str
    language_code: LanguageCode
