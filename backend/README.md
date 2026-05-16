# SoundGuard — FastAPI Backend

Async FastAPI backend for the SoundGuard audio editing platform.

## Stack

| Layer | Technology |
|---|---|
| Framework | FastAPI 0.111 + Uvicorn |
| Database | SQLite via SQLAlchemy 2.0 async + aiosqlite |
| Audio processing | pydub (editing) + mutagen (metadata) |
| Validation | Pydantic v2 |
| Tests | pytest-asyncio + httpx |

---

## Quick Start

```bash
# 1. Clone / enter the backend directory
cd sg-backend

# 2. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Copy env file
cp .env.example .env

# 5. Start the server
uvicorn app.main:app --reload --port 8000
```

The API is now live at **http://localhost:8000**

- Interactive docs: http://localhost:8000/api/v1/docs
- ReDoc: http://localhost:8000/api/v1/redoc
- Health check: http://localhost:8000/health

---

## Database

SQLite file is created automatically at `./soundguard.db` on first run.
Tables are also created automatically via `Base.metadata.create_all`.

Schema overview:

```
audio_files        — uploaded file + extracted metadata
  └── edit_sessions   — one session per file-open in the editor
        └── edit_operations  — each cut/silence/trim/… action
              └── regions    — time-range for the operation
  └── exported_files  — every processed download
```

---

## API Reference

All endpoints are prefixed with `/api/v1`.

### Audio Files

| Method | Path | Description |
|---|---|---|
| POST | `/audio/upload` | Upload audio file (multipart/form-data) |
| GET | `/audio/` | List all files (paginated) |
| GET | `/audio/{id}` | Get file metadata |
| GET | `/audio/{id}/stream` | Stream raw audio (for WaveSurfer) |
| DELETE | `/audio/{id}` | Delete file and all related records |

### Edit Sessions

| Method | Path | Description |
|---|---|---|
| POST | `/sessions/` | Create a new editing session |
| GET | `/sessions/{id}` | Get session + operation history |
| PATCH | `/sessions/{id}` | Update zoom / volume / mute / history_index |
| DELETE | `/sessions/{id}` | Delete session |
| GET | `/sessions/by-file/{file_id}` | List sessions for a file |

### Operations (Undo Stack)

| Method | Path | Description |
|---|---|---|
| POST | `/sessions/{id}/operations` | Push new edit operation |
| GET | `/sessions/{id}/operations` | List active operations |
| POST | `/sessions/{id}/undo` | Undo last operation |
| POST | `/sessions/{id}/redo` | Redo undone operation |

### Export

| Method | Path | Description |
|---|---|---|
| POST | `/sessions/{id}/export` | Apply edits + export audio |
| GET | `/exports/` | List all exports |
| GET | `/exports/{id}/download` | Download processed file |
| DELETE | `/exports/{id}` | Delete export |

---

## Connecting to the Next.js Frontend

In your Next.js project, add to `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Then update `HeroUpload.tsx` and `EditorUpload.tsx` to POST to
`${process.env.NEXT_PUBLIC_API_URL}/audio/upload` instead of
storing to `sessionStorage`. The returned `id` is then passed
to `SessionCreate` when the editor page loads.

---

## Running Tests

```bash
pip install pytest pytest-asyncio httpx
pytest -v
```

All 14 tests cover upload, session lifecycle, operations, undo/redo, and export.

---

## Project Structure

```
sg-backend/
├── app/
│   ├── main.py               ← FastAPI app factory
│   ├── core/
│   │   ├── config.py         ← Settings (pydantic-settings)
│   │   └── database.py       ← Engine, session, Base
│   ├── models/
│   │   └── models.py         ← SQLAlchemy ORM models
│   ├── schemas/
│   │   └── schemas.py        ← Pydantic request/response schemas
│   ├── services/
│   │   └── audio_service.py  ← Business logic (upload, edit, export)
│   └── routers/
│       ├── audio_files.py    ← /audio/* endpoints
│       ├── sessions.py       ← /sessions/* endpoints
│       └── exports.py        ← /exports/* endpoints
├── uploads/                  ← Raw uploaded files (auto-created)
├── exports/                  ← Processed exports (auto-created)
├── tests/
│   └── test_api.py           ← Integration test suite
├── .env.example
├── pytest.ini
└── requirements.txt
```
