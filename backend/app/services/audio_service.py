"""
app/services/audio_service.py

All audio business logic lives here — routers stay thin.
Uses pydub for audio manipulation, mutagen for metadata extraction.
"""
from __future__ import annotations

import os
import uuid
from pathlib import Path

import aiofiles
from fastapi import HTTPException, UploadFile, status
from mutagen import File as MutagenFile
from pydub import AudioSegment
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.models.models import AudioFile, EditOperation, EditSession, ExportedFile, Region
from app.schemas.schemas import (
    ExportRequest, OperationCreate, SessionCreate, SessionUpdate,
)


# ─── Helpers ──────────────────────────────────────────────────────

def _ext(filename: str) -> str:
    """Return lowercase extension including the dot, e.g. '.mp3'"""
    return Path(filename).suffix.lower()


def _validate_upload(file: UploadFile) -> None:
    """Raise 422 if file type or extension is not allowed."""
    ext = _ext(file.filename or "")
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Extension '{ext}' is not supported. "
                   f"Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}",
        )
    ct = (file.content_type or "").lower()
    if ct and ct not in settings.ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Content-type '{ct}' is not supported.",
        )


def _extract_metadata(file_path: Path) -> dict:
    """
    Use mutagen to extract audio metadata.
    Returns a dict with keys matching AudioFile columns.
    All values are None-safe so we never crash on exotic formats.
    """
    meta: dict = {
        "duration_seconds": None,
        "sample_rate": None,
        "channels": None,
        "bit_depth": None,
        "bitrate_kbps": None,
    }
    try:
        audio = MutagenFile(str(file_path))
        if audio is None:
            return meta
        info = getattr(audio, "info", None)
        if info is None:
            return meta

        meta["duration_seconds"] = round(getattr(info, "length", None) or 0, 4) or None
        meta["sample_rate"] = getattr(info, "sample_rate", None)
        meta["channels"] = getattr(info, "channels", None)
        # bits_per_sample only on some formats (WAV, FLAC)
        meta["bit_depth"] = getattr(info, "bits_per_sample", None)
        # bitrate is in bps, convert to kbps
        bps = getattr(info, "bitrate", None)
        if bps:
            meta["bitrate_kbps"] = int(bps / 1000)
    except Exception:
        pass  # best-effort — don't break upload on metadata failure
    return meta


# ─── AudioFile service ────────────────────────────────────────────

class AudioFileService:

    @staticmethod
    async def upload(db: AsyncSession, file: UploadFile) -> AudioFile:
        """Validate, save to disk, extract metadata, persist to DB."""
        _validate_upload(file)

        ext = _ext(file.filename or ".wav")
        stored_name = f"{uuid.uuid4()}{ext}"
        dest: Path = settings.UPLOAD_DIR / stored_name

        # Stream to disk
        content = await file.read()
        if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum size of "
                       f"{settings.MAX_UPLOAD_SIZE_BYTES // (1024*1024)} MB.",
            )

        async with aiofiles.open(dest, "wb") as f:
            await f.write(content)

        # Extract metadata
        meta = _extract_metadata(dest)

        record = AudioFile(
            original_name=file.filename or stored_name,
            stored_name=stored_name,
            file_path=str(dest),
            content_type=file.content_type or "audio/wav",
            extension=ext.lstrip("."),
            size_bytes=len(content),
            **meta,
        )
        db.add(record)
        await db.flush()   # get the id before commit
        await db.refresh(record)
        return record

    @staticmethod
    async def get(db: AsyncSession, file_id: str) -> AudioFile:
        result = await db.execute(
            select(AudioFile).where(AudioFile.id == file_id)
        )
        record = result.scalar_one_or_none()
        if not record:
            raise HTTPException(status_code=404, detail="Audio file not found.")
        return record

    @staticmethod
    async def list_all(
        db: AsyncSession, skip: int = 0, limit: int = 50
    ) -> tuple[list[AudioFile], int]:
        total_res = await db.execute(select(func.count(AudioFile.id)))
        total: int = total_res.scalar_one()

        res = await db.execute(
            select(AudioFile)
            .order_by(AudioFile.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(res.scalars().all()), total

    @staticmethod
    async def delete(db: AsyncSession, file_id: str) -> None:
        record = await AudioFileService.get(db, file_id)
        # Delete from disk
        try:
            os.remove(record.file_path)
        except FileNotFoundError:
            pass
        await db.delete(record)


# ─── EditSession service ──────────────────────────────────────────

class SessionService:

    @staticmethod
    async def create(db: AsyncSession, data: SessionCreate) -> EditSession:
        # Confirm the file exists
        await AudioFileService.get(db, data.audio_file_id)

        session = EditSession(
            audio_file_id=data.audio_file_id,
            zoom=data.zoom,
            volume=data.volume,
            is_muted=data.is_muted,
            history_index=-1,
        )
        db.add(session)
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def get(db: AsyncSession, session_id: str) -> EditSession:
        result = await db.execute(
            select(EditSession)
            .options(
                selectinload(EditSession.operations).selectinload(EditOperation.region)
            )
            .where(EditSession.id == session_id)
        )
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found.")
        return session

    @staticmethod
    async def update(
        db: AsyncSession, session_id: str, data: SessionUpdate
    ) -> EditSession:
        session = await SessionService.get(db, session_id)
        if data.zoom is not None:
            session.zoom = data.zoom
        if data.volume is not None:
            session.volume = data.volume
        if data.is_muted is not None:
            session.is_muted = data.is_muted
        if data.history_index is not None:
            session.history_index = data.history_index
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def list_for_file(
        db: AsyncSession, file_id: str
    ) -> list[EditSession]:
        res = await db.execute(
            select(EditSession)
            .where(EditSession.audio_file_id == file_id)
            .order_by(EditSession.created_at.desc())
        )
        return list(res.scalars().all())

    @staticmethod
    async def delete(db: AsyncSession, session_id: str) -> None:
        session = await SessionService.get(db, session_id)
        await db.delete(session)


# ─── EditOperation service ────────────────────────────────────────

class OperationService:

    @staticmethod
    async def push(
        db: AsyncSession, session_id: str, data: OperationCreate
    ) -> EditOperation:
        """
        Push a new operation onto the undo stack.
        Any operations AFTER the current history_index are discarded first
        (this is the standard undo/redo branching model).
        """
        session = await SessionService.get(db, session_id)

        # Truncate future branch
        current_idx = session.history_index
        ops_to_delete = [
            op for op in session.operations if op.sequence > current_idx
        ]
        for op in ops_to_delete:
            await db.delete(op)
        await db.flush()

        new_sequence = current_idx + 1

        op = EditOperation(
            session_id=session_id,
            sequence=new_sequence,
            op_type=data.op_type,
            description=data.description,
        )
        db.add(op)
        await db.flush()

        # Attach region if provided
        if data.region is not None:
            region = Region(
                operation_id=op.id,
                start_seconds=data.region.start,
                end_seconds=data.region.end,
                label=data.region.label,
                color=data.region.color,
            )
            db.add(region)
            await db.flush()

        # Advance history_index
        session.history_index = new_sequence
        await db.flush()

        # Re-query op with region eagerly loaded (avoids greenlet error on serialisation)
        from sqlalchemy import select as _select
        from sqlalchemy.orm import selectinload as _selectinload
        result = await db.execute(
            _select(EditOperation)
            .options(_selectinload(EditOperation.region))
            .where(EditOperation.id == op.id)
        )
        op = result.scalar_one()
        return op

    @staticmethod
    async def undo(db: AsyncSession, session_id: str) -> EditSession:
        """Decrement history_index (mirrors frontend UNDO action)."""
        session = await SessionService.get(db, session_id)
        if session.history_index < 0:
            raise HTTPException(status_code=400, detail="Nothing to undo.")
        session.history_index -= 1
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def redo(db: AsyncSession, session_id: str) -> EditSession:
        """Increment history_index (mirrors frontend REDO action)."""
        session = await SessionService.get(db, session_id)
        max_idx = max((op.sequence for op in session.operations), default=-1)
        if session.history_index >= max_idx:
            raise HTTPException(status_code=400, detail="Nothing to redo.")
        session.history_index += 1
        await db.flush()
        await db.refresh(session)
        return session

    @staticmethod
    async def list_active(
        db: AsyncSession, session_id: str
    ) -> list[EditOperation]:
        """Return only operations at or below the current history_index."""
        session = await SessionService.get(db, session_id)
        return [
            op for op in session.operations
            if op.sequence <= session.history_index
        ]


# ─── Export service ───────────────────────────────────────────────

class ExportService:

    @staticmethod
    async def export(
        db: AsyncSession, file_id: str, data: ExportRequest
    ) -> ExportedFile:
        """
        Apply all active edit operations from the session to the audio
        file and write the result to the exports directory.

        Operations supported for real audio manipulation:
          • cut / delete  → removes the selected region from the audio
          • silence       → replaces the selected region with silence
          • trim          → keeps only the selected region

        copy / paste / split are UI-only in the current frontend
        (no server-side audio transformation needed yet).
        """
        audio_rec = await AudioFileService.get(db, file_id)

        # Load source audio via pydub
        src_path = Path(audio_rec.file_path)
        fmt = audio_rec.extension  # e.g. "mp3"
        try:
            segment: AudioSegment = AudioSegment.from_file(str(src_path), format=fmt)
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail=f"Could not decode audio: {exc}",
            )

        # Apply active operations if a session is provided
        if data.session_id:
            session = await SessionService.get(db, data.session_id)
            active_ops = [
                op for op in session.operations
                if op.sequence <= session.history_index
            ]
            # Apply in sequence order
            for op in sorted(active_ops, key=lambda o: o.sequence):
                region = op.region
                if region is None:
                    continue   # copy / paste — skip
                start_ms = int(region.start_seconds * 1000)
                end_ms = int(region.end_seconds * 1000)
                # Clamp to actual duration
                start_ms = max(0, min(start_ms, len(segment)))
                end_ms = max(0, min(end_ms, len(segment)))
                if start_ms >= end_ms:
                    continue

                if op.op_type in ("cut", "delete"):
                    segment = segment[:start_ms] + segment[end_ms:]
                elif op.op_type == "silence":
                    silence = AudioSegment.silent(duration=(end_ms - start_ms))
                    segment = segment[:start_ms] + silence + segment[end_ms:]
                elif op.op_type == "trim":
                    segment = segment[start_ms:end_ms]

        # Write to exports dir
        export_fmt = data.export_format
        stored_name = f"soundguard_{uuid.uuid4()}.{export_fmt}"
        dest = settings.EXPORT_DIR / stored_name

        try:
            segment.export(str(dest), format=export_fmt)
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail=f"Export failed: {exc}",
            )

        export_record = ExportedFile(
            audio_file_id=file_id,
            session_id=data.session_id,
            file_path=str(dest),
            stored_name=stored_name,
            size_bytes=dest.stat().st_size,
            export_format=export_fmt,
        )
        db.add(export_record)
        await db.flush()
        await db.refresh(export_record)
        return export_record
