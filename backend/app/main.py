"""
app/main.py
FastAPI application factory — registers routers, CORS, DB init, and health check.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine, Base

# Import all models so SQLAlchemy registers them before create_all
from app.models import models  # noqa: F401

from app.routers import audio_files, sessions, exports, tamper


# ─── Lifespan (replaces deprecated @app.on_event) ────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create all tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✅  Database tables created / verified.")
    yield
    # Shutdown: dispose connection pool
    await engine.dispose()
    print("🔌  Database connection pool closed.")


# ─── App instance ─────────────────────────────────────────────────
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "Backend API for SoundGuard — Intelligent Audio Editing, "
        "Analysis, and Forensic Platform.\n\n"
        "**Frontend:** Next.js 14 (App Router)\n"
        "**Database:** SQLite via SQLAlchemy async\n"
        "**Audio processing:** pydub + mutagen"
    ),
    openapi_url=f"{settings.API_PREFIX}/openapi.json",
    docs_url=f"{settings.API_PREFIX}/docs",
    redoc_url=f"{settings.API_PREFIX}/redoc",
    lifespan=lifespan,
)

# ─── CORS ─────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────
app.include_router(audio_files.router, prefix=settings.API_PREFIX)
app.include_router(sessions.router,    prefix=settings.API_PREFIX)
app.include_router(exports.router,     prefix=settings.API_PREFIX)
app.include_router(tamper.router,      prefix=settings.API_PREFIX)


# ─── Health check ─────────────────────────────────────────────────
@app.get("/health", tags=["Health"], summary="Health check")
async def health() -> dict:
    return {
        "status": "ok",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
    }


@app.get("/", tags=["Health"], summary="Root redirect info")
async def root() -> dict:
    return {
        "message": f"SoundGuard API v{settings.VERSION}",
        "docs": f"{settings.API_PREFIX}/docs",
        "health": "/health",
    }
