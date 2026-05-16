"""
app/models/models.py

SQLAlchemy ORM models — mirrors every concept in the frontend:

  AudioFile      → uploaded file + extracted metadata
  EditSession    → one editing session per file (tracks duration, zoom, volume)
  EditOperation  → one undo-able action (cut / silence / trim / …)
  Region         → a time-range selection used in an operation
  ExportedFile   → download record after the user hits "Download"

Relationships:
  AudioFile  1 ─── * EditSession
  EditSession 1 ─── * EditOperation
  EditOperation 1 ─── 1 Region  (nullable — copy/paste have no region)
  AudioFile  1 ─── * ExportedFile
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey,
    Integer, String, Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


# ─────────────────────────────────────────────────────────────────
class AudioFile(Base):
    """
    Represents a single uploaded audio file.
    Stored on disk at uploads/<stored_filename>.
    """
    __tablename__ = "audio_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    # Original name as given by the user
    original_name: Mapped[str] = mapped_column(String(512), nullable=False)
    # Name on disk (uuid + extension) to avoid collisions
    stored_name: Mapped[str] = mapped_column(String(512), nullable=False, unique=True)
    # Relative path within UPLOAD_DIR
    file_path: Mapped[str] = mapped_column(String(1024), nullable=False)

    # MIME type reported by browser (e.g. "audio/mpeg")
    content_type: Mapped[str] = mapped_column(String(64), nullable=False)
    # Extension without dot (e.g. "mp3")
    extension: Mapped[str] = mapped_column(String(16), nullable=False)
    # Raw bytes
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    # Extracted by mutagen after upload
    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    sample_rate: Mapped[int | None] = mapped_column(Integer, nullable=True)
    channels: Mapped[int | None] = mapped_column(Integer, nullable=True)
    bit_depth: Mapped[int | None] = mapped_column(Integer, nullable=True)
    bitrate_kbps: Mapped[int | None] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, nullable=False
    )

    # Relationships
    sessions: Mapped[list["EditSession"]] = relationship(
        "EditSession", back_populates="audio_file", cascade="all, delete-orphan"
    )
    exports: Mapped[list["ExportedFile"]] = relationship(
        "ExportedFile", back_populates="audio_file", cascade="all, delete-orphan"
    )


# ─────────────────────────────────────────────────────────────────
class EditSession(Base):
    """
    One editing session opened by a user for a specific AudioFile.
    Captures the overall editor state (zoom, volume) and owns
    the ordered list of EditOperations (the undo/redo stack).
    """
    __tablename__ = "edit_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    audio_file_id: Mapped[str] = mapped_column(
        ForeignKey("audio_files.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Mirrors EditorState fields that are worth persisting
    zoom: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    volume: Mapped[float] = mapped_column(Float, default=0.8, nullable=False)
    is_muted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Index into operations list (for undo/redo position)
    history_index: Mapped[int] = mapped_column(Integer, default=-1, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now, nullable=False
    )

    # Relationships
    audio_file: Mapped["AudioFile"] = relationship("AudioFile", back_populates="sessions")
    operations: Mapped[list["EditOperation"]] = relationship(
        "EditOperation",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="EditOperation.sequence",
    )


# ─────────────────────────────────────────────────────────────────
class EditOperation(Base):
    """
    One undo-able operation within an EditSession.
    Mirrors EditOperation in editor.ts:
      type  → 'cut' | 'silence' | 'trim' | 'split' | 'copy' | 'paste' | 'delete'
    """
    __tablename__ = "edit_operations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(
        ForeignKey("edit_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Position in the undo stack (0-based, ascending)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)

    # Matches frontend EditOperation.type
    op_type: Mapped[str] = mapped_column(String(32), nullable=False)
    # Human-readable label shown in the Edit History sidebar
    description: Mapped[str] = mapped_column(String(512), nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, nullable=False
    )

    # Relationships
    session: Mapped["EditSession"] = relationship("EditSession", back_populates="operations")
    region: Mapped["Region | None"] = relationship(
        "Region", back_populates="operation",
        uselist=False, cascade="all, delete-orphan"
    )


# ─────────────────────────────────────────────────────────────────
class Region(Base):
    """
    A time-range selection attached to one EditOperation.
    Mirrors frontend Region interface:
      id, start, end, label, color
    """
    __tablename__ = "regions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    operation_id: Mapped[str] = mapped_column(
        ForeignKey("edit_operations.id", ondelete="CASCADE"),
        nullable=False, unique=True, index=True
    )

    start_seconds: Mapped[float] = mapped_column(Float, nullable=False)
    end_seconds: Mapped[float] = mapped_column(Float, nullable=False)
    label: Mapped[str | None] = mapped_column(String(256), nullable=True)
    color: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # Relationships
    operation: Mapped["EditOperation"] = relationship("EditOperation", back_populates="region")


# ─────────────────────────────────────────────────────────────────
class ExportedFile(Base):
    """
    Records every download (export) of a processed audio file.
    Stored in exports/<filename>.
    """
    __tablename__ = "exported_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    audio_file_id: Mapped[str] = mapped_column(
        ForeignKey("audio_files.id", ondelete="CASCADE"), nullable=False, index=True
    )
    session_id: Mapped[str | None] = mapped_column(
        ForeignKey("edit_sessions.id", ondelete="SET NULL"), nullable=True, index=True
    )

    # Path within EXPORT_DIR
    file_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    stored_name: Mapped[str] = mapped_column(String(512), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    # Format of the exported file (e.g. "mp3", "wav")
    export_format: Mapped[str] = mapped_column(String(16), nullable=False, default="wav")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, nullable=False
    )

    # Relationships
    audio_file: Mapped["AudioFile"] = relationship("AudioFile", back_populates="exports")


# ─────────────────────────────────────────────────────────────────
class TamperAnalysis(Base):
    """
    One tamper-detection job result for an AudioFile.
    Stores method used, overall verdict, confidence score,
    and a JSON-encoded list of suspicious segment findings.
    """
    __tablename__ = "tamper_analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    audio_file_id: Mapped[str] = mapped_column(
        ForeignKey("audio_files.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # "dsp" | "rawnet3"
    method: Mapped[str] = mapped_column(String(16), nullable=False)
    # "authentic" | "tampered" | "ai_generated" | "inconclusive"
    verdict: Mapped[str] = mapped_column(String(32), nullable=False)
    # 0.0 – 1.0
    confidence: Mapped[float] = mapped_column(Float, nullable=False)

    # JSON string: list of { start, end, type, confidence, description }
    segments_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")

    # Path to cleaned audio (if user requested removal of altered segments)
    cleaned_file_path: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    cleaned_file_name: Mapped[str | None] = mapped_column(String(512), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, nullable=False
    )

    # Relationships
    audio_file: Mapped["AudioFile"] = relationship("AudioFile")
