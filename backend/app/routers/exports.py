"""
app/routers/exports.py

Endpoints for listing and downloading exported (processed) audio files.

  GET    /api/v1/exports/                          List all exports
  GET    /api/v1/exports/{id}/download             Download a processed file
  DELETE /api/v1/exports/{id}                      Delete export record + file
"""
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.models import ExportedFile
from app.schemas.schemas import ExportOut, MessageResponse

router = APIRouter(prefix="/exports", tags=["Exports"])


async def _get_export(db: AsyncSession, export_id: str) -> ExportedFile:
    result = await db.execute(
        select(ExportedFile).where(ExportedFile.id == export_id)
    )
    rec = result.scalar_one_or_none()
    if not rec:
        raise HTTPException(status_code=404, detail="Export not found.")
    return rec


@router.get(
    "/",
    response_model=list[ExportOut],
    summary="List exported files",
)
async def list_exports(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> list[ExportOut]:
    res = await db.execute(
        select(ExportedFile)
        .order_by(ExportedFile.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    items = res.scalars().all()
    return [
        ExportOut(
            **{k: v for k, v in item.__dict__.items() if not k.startswith("_")},
            download_url=f"/api/v1/exports/{item.id}/download",
        )
        for item in items
    ]


@router.get(
    "/{export_id}/download",
    summary="Download a processed audio file",
    response_class=FileResponse,
)
async def download_export(
    export_id: str,
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    rec = await _get_export(db, export_id)
    if not Path(rec.file_path).exists():
        raise HTTPException(status_code=404, detail="Export file not found on disk.")
    return FileResponse(
        path=rec.file_path,
        media_type=f"audio/{rec.export_format}",
        filename=rec.stored_name,
    )


@router.delete(
    "/{export_id}",
    response_model=MessageResponse,
    summary="Delete an export record and its file",
)
async def delete_export(
    export_id: str,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    rec = await _get_export(db, export_id)
    try:
        os.remove(rec.file_path)
    except FileNotFoundError:
        pass
    await db.delete(rec)
    return MessageResponse(message="Export deleted.")
