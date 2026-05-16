"""
app/schemas/schemas.py
Pydantic v2 request/response schemas.
Every schema maps directly to what the Next.js frontend sends or expects.
"""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


# ─── Shared primitives ────────────────────────────────────────────

class RegionIn(BaseModel):
    """Mirrors frontend Region interface."""
    start: float = Field(..., ge=0, description="Start time in seconds")
    end: float = Field(..., ge=0, description="End time in seconds")
    label: str | None = None
    color: str | None = None

    @model_validator(mode="after")
    def end_after_start(self) -> "RegionIn":
        if self.end <= self.start:
            raise ValueError("end must be greater than start")
        return self


class RegionOut(BaseModel):
    id: str
    start_seconds: float
    end_seconds: float
    label: str | None
    color: str | None

    model_config = {"from_attributes": True}


# ─── AudioFile schemas ────────────────────────────────────────────

class AudioFileMeta(BaseModel):
    """Metadata returned after a successful upload."""
    id: str
    original_name: str
    stored_name: str
    content_type: str
    extension: str
    size_bytes: int
    duration_seconds: float | None
    sample_rate: int | None
    channels: int | None
    bit_depth: int | None
    bitrate_kbps: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AudioFileList(BaseModel):
    items: list[AudioFileMeta]
    total: int


# ─── EditSession schemas ──────────────────────────────────────────

class SessionCreate(BaseModel):
    """Body sent when the frontend opens the editor for a file."""
    audio_file_id: str
    zoom: float = Field(1.0, ge=1.0, le=100.0)
    volume: float = Field(0.8, ge=0.0, le=1.0)
    is_muted: bool = False


class SessionUpdate(BaseModel):
    """Partial update — zoom, volume, mute, history_index."""
    zoom: float | None = Field(None, ge=1.0, le=100.0)
    volume: float | None = Field(None, ge=0.0, le=1.0)
    is_muted: bool | None = None
    history_index: int | None = Field(None, ge=-1)


class SessionOut(BaseModel):
    id: str
    audio_file_id: str
    zoom: float
    volume: float
    is_muted: bool
    history_index: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class SessionWithOperations(SessionOut):
    operations: list["EditOperationOut"] = []

    model_config = {"from_attributes": True}


# ─── EditOperation schemas ────────────────────────────────────────

EditOpType = Literal["cut", "silence", "trim", "split", "copy", "paste", "delete"]


class OperationCreate(BaseModel):
    """
    Body sent when the user performs a toolbar action (Cut, Silence, …).
    Matches the frontend's PUSH_HISTORY action payload.
    """
    op_type: EditOpType
    description: str = Field(..., min_length=1, max_length=512)
    region: RegionIn | None = None   # None for copy / paste


class EditOperationOut(BaseModel):
    id: str
    session_id: str
    sequence: int
    op_type: str
    description: str
    created_at: datetime
    region: RegionOut | None

    model_config = {"from_attributes": True}


# ─── Export schemas ───────────────────────────────────────────────

class ExportRequest(BaseModel):
    session_id: str | None = None
    export_format: Literal["wav", "mp3", "ogg", "flac"] = "wav"


class ExportOut(BaseModel):
    id: str
    audio_file_id: str
    session_id: str | None
    stored_name: str
    size_bytes: int
    export_format: str
    created_at: datetime
    download_url: str   # injected by the router, not stored in DB

    model_config = {"from_attributes": True}


# ─── Generic responses ────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str


class ErrorDetail(BaseModel):
    detail: str


# Allow forward references to resolve
SessionWithOperations.model_rebuild()


# ─── Tamper Detection schemas ──────────────────────────────────────

TamperMethod = Literal["dsp", "rawnet3"]
TamperVerdict = Literal["authentic", "tampered", "ai_generated", "inconclusive"]


class SuspiciousSegment(BaseModel):
    """One flagged time-range in the audio."""
    start: float         # seconds
    end: float           # seconds
    seg_type: str        # "splice" | "insertion" | "deletion" | "ai_generated" | "noise_discontinuity"
    confidence: float    # 0-1
    description: str     # human-readable explanation


class TamperRequest(BaseModel):
    method: TamperMethod = "dsp"


class CleanRequest(BaseModel):
    analysis_id: str
    export_format: Literal["wav", "mp3", "flac"] = "wav"


class TamperAnalysisOut(BaseModel):
    id: str
    audio_file_id: str
    method: str
    verdict: str
    confidence: float
    segments: list[SuspiciousSegment]
    cleaned_file_name: str | None
    has_cleaned: bool
    created_at: datetime
    download_url: str | None   # injected by router

    model_config = {"from_attributes": True}
