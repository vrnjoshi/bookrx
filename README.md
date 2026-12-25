# BookRx

**Read more books and remember what sticks** — built for the Sarvam Year-End Hackathon (`Resolution 01 · Read More Books`).

BookRx chains **4 Sarvam AI capabilities** into one cohesive 3-step workflow:
1. **Reading Prescription + Best Platform Recommender** (`sarvam-105b` via `POST /v2/chat/completions` with strict `json_schema`).
2. **Document Parse** (`sarvam-vision-v1` via async `POST /doc-ai/v1/job/parse` — supports printed text + handwritten margin notes) → **Active-Recall Takeaways & Feynman Check** (`sarvam-105b`).
3. **Multilingual Brief & Audio Recap** (`mayura:v1` translation across 11 Indic languages + **Sarvam's latest TTS model**).

## Quick Start

### 1. Configure `.env`
Copy `.env.example` to `.env` (already ignored by `.gitignore`) and set your key:
```bash
cp .env.example .env
# Edit .env with your SARVAM_API_KEY
```

To configure **Sarvam's latest TTS model** from your hackathon access, update `.env`:
```env
SARVAM_TTS_MODEL=<model_id_from_dashboard>
SARVAM_TTS_SPEAKER=<speaker_id_from_dashboard>
```

### 2. Run the FastAPI Backend
```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
```
Health check: `http://127.0.0.1:8000/api/health`  
Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 3. Run the React (Vite) Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` directly to `http://127.0.0.1:8000`.

### 4. Daily Streak Smoke Test (Dec 25 – Dec 29)
```bash
cd backend
uv run python scripts/streak_check.py
```

## Security Hygiene
- API key is kept strictly server-side in `.env` (git-ignored) and never exposed to the browser.
- Strict CORS (`ALLOWED_ORIGINS`), security response headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`).
- Pydantic v2 validation on all JSON payloads; strict MIME type allowlist and 10 MB size cap on uploads.
- Dependencies pinned/resolved to latest patched releases via `uv.lock` and `package-lock.json`.
