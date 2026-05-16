"""
app/routers/audio_files.py

Endpoints for uploading, listing, retrieving and deleting audio files.

  POST   /api/v1/audio/upload          Upload a new file
  GET    /api/v1/audio/                List all uploaded files
  GET    /api/v1/audio/{id}            Get file metadata
  DELETE /api/v1/audio/{id}            Delete file (and all sessions/exports)
  GET    /api/v1/audio/{id}/stream     Stream the raw file for playback
"""
from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.schemas import AudioFileList, AudioFileMeta, MessageResponse
from app.services.audio_service import AudioFileService

router = APIRouter(prefix="/audio", tags=["Audio Files"])


@router.post(
    "/upload",
    response_model=AudioFileMeta,
    status_code=status.HTTP_201_CREATED,
    summary="Upload an audio file",
    description=(
        "Accept a multipart/form-data upload. Validates format and size, "
        "saves to disk, extracts metadata with mutagen, persists to DB."
    ),
)
async def upload_audio(
    file: UploadFile = File(..., description="Audio file (MP3, WAV, AAC, FLAC, OGG, M4A)"),
    db: AsyncSession = Depends(get_db),
) -> AudioFileMeta:
    record = await AudioFileService.upload(db, file)
    return AudioFileMeta.model_validate(record)


@router.get(
    "/",
    response_model=AudioFileList,
    summary="List uploaded audio files",
)
async def list_audio_files(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> AudioFileList:
    items, total = await AudioFileService.list_all(db, skip=skip, limit=limit)
    return AudioFileList(
        items=[AudioFileMeta.model_validate(i) for i in items],
        total=total,
    )


@router.get(
    "/{file_id}",
    response_model=AudioFileMeta,
    summary="Get audio file metadata",
)
async def get_audio_file(
    file_id: str,
    db: AsyncSession = Depends(get_db),
) -> AudioFileMeta:
    record = await AudioFileService.get(db, file_id)
    return AudioFileMeta.model_validate(record)


@router.get(
    "/{file_id}/stream",
    summary="Stream raw audio file",
    description=(
        "Returns the raw audio binary for in-browser playback. "
        "WaveSurfer.js fetches this URL via XHR when given a backend-hosted file."
    ),
    response_class=FileResponse,
)
async def stream_audio(
    file_id: str,
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    record = await AudioFileService.get(db, file_id)
    return FileResponse(
        path=record.file_path,
        media_type=record.content_type,
        filename=record.original_name,
    )


@router.delete(
    "/{file_id}",
    response_model=MessageResponse,
    summary="Delete an audio file",
    description="Removes the file from disk and all related DB records.",
)
async def delete_audio_file(
    file_id: str,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    await AudioFileService.delete(db, file_id)
    return MessageResponse(message="Audio file deleted.")
