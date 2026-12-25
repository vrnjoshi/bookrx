"""BookRx FastAPI entry point with strict CORS and security headers."""

from __future__ import annotations

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routes import parse, prescribe, quiz, translate, tts

app = FastAPI(
    title="BookRx API",
    description="Reading Prescription, Platform Recommender & Memory Retention powered by Sarvam AI.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next) -> Response:
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/api/health", tags=["health"])
async def health() -> dict[str, object]:
    return {
        "status": "ok",
        "api_key_configured": settings.api_key_configured,
        "models": {
            "chat": settings.sarvam_chat_model,
            "tts": settings.sarvam_tts_model,
            "translate": settings.sarvam_translate_model,
        },
    }


app.include_router(prescribe.router)
app.include_router(parse.router)
app.include_router(quiz.router)
app.include_router(translate.router)
app.include_router(tts.router)
