# BookRx

**Read more books and remember what sticks** — built for the Sarvam Year-End Hackathon (`Resolution 01 · Read More Books` + `Beta Testers`).

- **Live App:** https://bookrx-two.vercel.app *(backend hosted on Render Free tier — first click after idle may take ~30–50s to wake up)*
- **API Health:** https://bookrx-api.onrender.com/api/health

BookRx turns a reader's daily friction into a complete **read → listen → remember** workflow across **English + 10 Indian languages**, chaining **4 Sarvam AI capabilities** behind a fast, secure FastAPI backend and a responsive React (Vite + TypeScript + Tailwind v4) frontend.

## Architecture

```mermaid
flowchart LR
    U["Reader (Desktop / Mobile)"] --> FE["React + Vite + Tailwind v4\n(Global Output Language · In-Memory Cache · Spotlight Tour)"]
    FE -->|"/api/prescribe"| BE["FastAPI Backend\n(Pydantic v2 · Security Headers · LRU Cache)"]
    FE -->|"/api/parse"| BE
    FE -->|"/api/quiz/*"| BE
    FE -->|"/api/translate"| BE
    FE -->|"/api/tts"| BE

    BE -->|"POST /v2/chat/completions"| C["Sarvam 105B\nPrescription, Platform Match & Feynman Grading"]
    BE -->|"POST /doc-ai/v1/job/parse + poll"| D["Document AI (sarvam-vision-v1)\nPDF & Book-Page OCR + Margin Notes"]
    BE -->|"POST /translate"| M["Mayura (mayura:v1)\nLive Translation across 11 Languages"]
    BE -->|"POST /text-to-speech"| T["Sarvam's latest TTS model\nAdjustable-Pace Audio Briefs & Recaps"]
```

## Features
- **1-Click Judge Demo Mode:** `Metro Commuter` and `Night Doomscroller` presets with active highlight state + interactive 5-step spotlight walkthrough.
- **Tap-First Reading Prescription:** Pick quick chips (or type your own) → get 2 matched books, a habit cue, and the **single best platform** (e.g., Libby, Audible, Kindle) with an honest trade-off.
- **Document AI Ingestion:** Drag-and-drop PDF or book-page photo upload (supports printed text + handwritten margin notes) — tested live on multi-page PDFs with safe trimming for quiz generation.
- **Active Recall & Commute Audio:** 3 key takeaways, a 2-minute Feynman teach-back quiz graded by `sarvam-105b`, and natural spoken audio briefs/recaps powered by **Sarvam's latest TTS model**.
- **Indian Heritage UX:** Custom lotus-book SVG mark, dynamic native-script app name across all 11 languages (`पुस्तकRx`, `বইRx`, `புத்தகம்Rx`, `పుస్తకంRx`, etc.), and a rotating original-Sanskrit Bhagavad Gita footer verse.
- **Global Output Language Switcher:** One clean picker in the top header automatically translates **every** field of existing prescriptions, takeaways, and quizzes via `mayura:v1` and syncs the TTS player across **English + 10 Indian languages** (`hi`, `bn`, `ta`, `te`, `gu`, `kn`, `ml`, `mr`, `pa`, `od`).
- **API Efficiency:** Bounded LRU caching on the backend + in-memory caching on the frontend prevent duplicate `translate` and `TTS` requests when toggling languages or replaying audio.

## Quick Start

### 1. Configure `.env`
```bash
cp .env.example .env
# Fill in SARVAM_API_KEY (and optional SARVAM_TTS_MODEL / SARVAM_TTS_SPEAKER)
```

### 2. Run the FastAPI Backend
```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
```
- Health check: `http://127.0.0.1:8000/api/health`
- Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 3. Run the React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` directly to `http://127.0.0.1:8000`.

### 4. Run Tests & Daily Smoke Check
```bash
# Offline unit tests (mocked Sarvam APIs, upload validation, caching)
cd backend && uv run python -m unittest discover -s tests -v

# Live Sarvam API smoke check
cd backend && uv run python scripts/streak_check.py
```

## Deploy (Live Link)
- **Backend (Render):** Use the included [render.yaml](render.yaml) (`rootDir: backend`). Set `SARVAM_API_KEY`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, and `ALLOWED_ORIGINS` (your Vercel URL).
- **Frontend (Vercel):** Deploy `frontend/` (uses [vercel.json](frontend/vercel.json)). Set `VITE_API_BASE_URL` to your Render backend URL.

## Security & Privacy Hygiene
- API keys stay strictly server-side in `.env` (git-ignored) and are never sent to the browser.
- Strict CORS (`ALLOWED_ORIGINS`), security response headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`).
- Pydantic v2 bounds on every endpoint; strict MIME allowlist (`pdf`, `png`, `jpeg`, `webp`), sanitized filenames, and 10 MB upload cap.
- Zero runtime vulnerabilities (`npm audit`: 0 vulnerabilities) and latest patched Python packages locked in `backend/uv.lock`.
