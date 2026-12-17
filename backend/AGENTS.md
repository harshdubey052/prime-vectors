# Backend Agent Rules — Solar ROI API

## Strict Folder Isolation
- Modify ONLY files inside `backend/` (plus root `.gitignore` ONLY to ignore `.env`, `__pycache__/`, `*.pyc`, `.pytest_cache/`).
- NEVER create, edit, move, or delete anything inside `frontend/` or `pitch-data/`.
- NEVER run `git push` automatically; show `git status` and suggest commit commands for the user to approve.

## Environment & Encoding
- Windows 11, Python 3.12. Always invoke CLI tools via `python -m` (e.g., `python -m pip`, `python -m uvicorn`, `python -m pytest`).
- Always write `requirements.txt`, JSON, `.env.example`, Markdown, and Python files in UTF-8 without BOM (never UTF-16).
- Never print, log, hardcode, or commit API keys or `.env` values.

## Render Deployment & Imports
- Render deploys with `Root Directory: backend` and `Start Command: uvicorn main:app --host 0.0.0.0 --port $PORT`.
- Always use imports relative to `backend/` (e.g., `from services.roi_engine import ...`, NOT `from backend.services...`), and verify tests and `uvicorn` from inside `backend/`.

## Tech Stack & API Constraints
- Framework: FastAPI + Uvicorn + Pydantic v2 + `python-dotenv` + `httpx`.
- Gemini SDK: `google-genai>=2.3.0` using the **Interactions API** (`client.interactions.create`), NOT legacy `generateContent`.
- Model: `gemini-3.5-flash-lite` (never `gemini-2.5-flash`).
- Privacy & Safety: Always pass `store=False` when calling `interactions.create`.
- Structured Output: Pass `response_format={"type": "text", "mime_type": "application/json", "schema": RoofAnalysisSchema.model_json_schema()}`. Do not put `ge`/`le` bounds in the Gemini schema; clamp numbers in Python after validation.
- CORS: Use `CORSMiddleware` with `allow_origins=["*"]`, `allow_credentials=False`, `allow_methods=["*"]`, `allow_headers=["*"]`.
- Preserve existing endpoint paths and JSON keys so the frontend integration does not break.
