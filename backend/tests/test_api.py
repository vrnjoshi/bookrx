"""Fast offline unit tests for BookRx FastAPI endpoints and caching."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient

import sarvam_client
from main import app

client = TestClient(app)


class BookRxAPITests(unittest.TestCase):
    def setUp(self) -> None:
        sarvam_client._translate_cache.clear()
        sarvam_client._tts_cache.clear()

    def test_health_and_security_headers(self) -> None:
        resp = client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("models", body)
        self.assertEqual(resp.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(resp.headers.get("x-frame-options"), "DENY")

    def test_parse_rejects_unsupported_file_type(self) -> None:
        resp = client.post(
            "/api/parse",
            files={"file": ("malware.exe", b"MZ123", "application/x-msdownload")},
        )
        self.assertEqual(resp.status_code, 415)

    def test_parse_rejects_empty_file(self) -> None:
        resp = client.post(
            "/api/parse",
            files={"file": ("empty.pdf", b"", "application/pdf")},
        )
        self.assertEqual(resp.status_code, 400)

    def test_parse_rejects_invalid_job_id(self) -> None:
        resp = client.get("/api/parse/bad$id")
        self.assertEqual(resp.status_code, 400)

    def test_prescribe_validation_error_on_short_fields(self) -> None:
        resp = client.post(
            "/api/prescribe",
            json={
                "blocker": "x",
                "daily_pocket": "10m",
                "budget_format": "free",
                "goal_mood": "calm",
                "language": "en-IN",
            },
        )
        self.assertEqual(resp.status_code, 422)

    def test_quiz_generate_accepts_long_pdf_text_and_trims(self) -> None:
        long_text = "Habit loop cue craving response reward. " * 1000  # ~40k chars
        fake_quiz = {
            "takeaways": ["T1", "T2", "T3"],
            "questions": [
                {"id": "q1", "prompt": "Explain cue", "hint": "Trigger", "model_answer": "Starts habit"},
                {"id": "q2", "prompt": "Explain reward", "hint": "Payoff", "model_answer": "Reinforces loop"},
            ],
            "audio_recap_script": "Quick recap of habit loops.",
        }
        with patch("routes.quiz.chat_json", new=AsyncMock(return_value=fake_quiz)) as mock_chat:
            resp = client.post(
                "/api/quiz/generate",
                json={"source_text": long_text, "book_title": "Long PDF", "language": "en-IN"},
            )
        self.assertEqual(resp.status_code, 200)
        sent_user_prompt = mock_chat.call_args.kwargs["messages"][1]["content"]
        self.assertIn("Excerpt trimmed to first 16,000 characters", sent_user_prompt)

    def test_translate_cache_avoids_duplicate_upstream_calls(self) -> None:
        mock_response = unittest.mock.MagicMock(status_code=200)
        mock_response.json.return_value = {
            "translated_text": "नमस्ते",
            "source_language_code": "en-IN",
        }
        with (
            patch("sarvam_client._auth_headers", return_value={"api-subscription-key": "test"}),
            patch("httpx.AsyncClient.post", new=AsyncMock(return_value=mock_response)) as mock_post,
        ):
            r1 = client.post(
                "/api/translate",
                json={"text": "Hello", "target_language_code": "hi-IN"},
            )
            r2 = client.post(
                "/api/translate",
                json={"text": "Hello", "target_language_code": "hi-IN"},
            )
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r1.json()["translated_text"], "नमस्ते")
        self.assertEqual(mock_post.await_count, 1)

    def test_tts_cache_avoids_duplicate_upstream_calls(self) -> None:
        mock_response = unittest.mock.MagicMock(status_code=200)
        mock_response.json.return_value = {"audios": ["AAAA"]}
        with (
            patch("sarvam_client._auth_headers", return_value={"api-subscription-key": "test"}),
            patch("httpx.AsyncClient.post", new=AsyncMock(return_value=mock_response)) as mock_post,
        ):
            r1 = client.post(
                "/api/tts",
                json={"text": "Read one page.", "target_language_code": "en-IN", "pace": 1.0},
            )
            r2 = client.post(
                "/api/tts",
                json={"text": "Read one page.", "target_language_code": "en-IN", "pace": 1.0},
            )
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r1.json()["audio_base64"], "AAAA")
        self.assertEqual(mock_post.await_count, 1)


if __name__ == "__main__":
    unittest.main()
