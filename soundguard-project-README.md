# SoundGuard — Full Project

Intelligent Audio Editing, Analysis, and Forensic Platform.

## Structure

```
soundguard/          ← Next.js 14 frontend
sg-backend/          ← FastAPI backend
```

---

## Quick Start

### 1 — Backend

```bash
cd sg-backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

API docs → http://localhost:8000/api/v1/docs

### 2 — Frontend

```bash
cd soundguard
npm install
# Optional: create .env.local and set NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
npm run dev
```

App → http://localhost:3000

---

## Modules

| Module | Status | Route |
|---|---|---|
| 01 Audio Editing Studio | ✅ Full | `/editor` |
| 02 Tamper Detection | ✅ Full | `/tamper-detection` |
| 03 Noise Removal | 🔜 Coming Soon | `/noise-removal` |
| 04 Quality Enhancement | 🔜 Coming Soon | `/quality-enhancement` |

---

## Backend API (18 + 6 = 24 endpoints)

| Group | Endpoints |
|---|---|
| Audio Files | Upload, List, Get, Stream, Delete |
| Edit Sessions | Create, Get, Update, Delete, List-by-file |
| Operations | Push, List-active, Undo, Redo |
| Export | Export, List, Download, Delete |
| **Tamper Detection** | **Analyse, List-analyses, Get-analysis, Clean, Download-cleaned, Delete** |

### Tamper Detection endpoints

```
POST /api/v1/tamper/{file_id}/analyse          Run DSP or RawNet3 analysis
GET  /api/v1/tamper/{file_id}/analyses          List all analyses for a file
GET  /api/v1/tamper/analysis/{id}               Get single result
POST /api/v1/tamper/{file_id}/clean             Generate cleaned audio
GET  /api/v1/tamper/analysis/{id}/download      Download cleaned file
DELETE /api/v1/tamper/analysis/{id}             Delete analysis
```

---

## Running Tests

```bash
cd sg-backend
pytest -v      # 20 tests, all passing
```
