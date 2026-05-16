"""
app/routers/tamper.py

Endpoints for Module 2 — Tamper Detection.

  POST   /api/v1/tamper/{file_id}/analyse          Run DSP or RawNet3 analysis
  GET    /api/v1/tamper/{file_id}/analyses          List analyses for a file
  GET    /api/v1/tamper/analysis/{id}               Get single analysis result
  POST   /api/v1/tamper/{file_id}/clean             Remove flagged segments
  GET    /api/v1/tamper/analysis/{id}/download      Download cleaned audio
  DELETE /api/v1/tamper/analysis/{id}               Delete analysis record
"""
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.schemas import CleanRequest, TamperAnalysisOut, TamperRequest
from app.services.tamper_service import TamperService

router = APIRouter(prefix="/tamper", tags=["Tamper Detection"])


def _build_out(analysis, request=None) -> TamperAnalysisOut:
    data = TamperService._to_out(analysis)
    return TamperAnalysisOut(**data)


@router.post(
    "/{file_id}/analyse",
    response_model=TamperAnalysisOut,
    status_code=status.HTTP_201_CREATED,
    summary="Run tamper detection on an audio file",
    description=(
        "Analyses the file using the chosen method:\n"
        "- **dsp**: signal-processing pipeline (energy, ZCR, spectral flux, DC offset, spectral flatness)\n"
        "- **rawnet3**: deeper analysis with tighter thresholds + cepstral features simulating RawNet3\n\n"
        "Returns verdict, confidence score, and a list of suspicious segments with timestamps."
    ),
)
async def analyse(
    file_id: str,
    req: TamperRequest,
    db: AsyncSession = Depends(get_db),
) -> TamperAnalysisOut:
    analysis = await TamperService.analyse(db, file_id, req)
    return _build_out(analysis)


@router.get(
    "/{file_id}/analyses",
    response_model=list[TamperAnalysisOut],
    summary="List all analyses for a file",
)
async def list_analyses(
    file_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[TamperAnalysisOut]:
    items = await TamperService.list_for_file(db, file_id)
    return [_build_out(a) for a in items]


@router.get(
    "/analysis/{analysis_id}",
    response_model=TamperAnalysisOut,
    summary="Get a single analysis result",
)
async def get_analysis(
    analysis_id: str,
    db: AsyncSession = Depends(get_db),
) -> TamperAnalysisOut:
    analysis = await TamperService.get(db, analysis_id)
    return _build_out(analysis)


@router.post(
    "/{file_id}/clean",
    response_model=TamperAnalysisOut,
    summary="Remove flagged segments and produce a cleaned audio file",
    description=(
        "Replaces each suspicious segment identified in the given analysis "
        "with silence, then exports the cleaned audio. "
        "The download URL is returned in the response."
    ),
)
async def clean_audio(
    file_id: str,
    req: CleanRequest,
    db: AsyncSession = Depends(get_db),
) -> TamperAnalysisOut:
    analysis = await TamperService.clean(db, file_id, req)
    return _build_out(analysis)


@router.get(
    "/analysis/{analysis_id}/download",
    summary="Download cleaned audio",
    response_class=FileResponse,
)
async def download_cleaned(
    analysis_id: str,
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    analysis = await TamperService.get(db, analysis_id)
    if not analysis.cleaned_file_path:
        raise HTTPException(status_code=404, detail="No cleaned file for this analysis.")
    if not Path(analysis.cleaned_file_path).exists():
        raise HTTPException(status_code=404, detail="Cleaned file not found on disk.")
    ext = Path(analysis.cleaned_file_path).suffix.lstrip(".")
    return FileResponse(
        path=analysis.cleaned_file_path,
        media_type=f"audio/{ext}",
        filename=analysis.cleaned_file_name or "cleaned_audio.wav",
    )


@router.delete(
    "/analysis/{analysis_id}",
    summary="Delete an analysis record and its cleaned file",
)
async def delete_analysis(
    analysis_id: str,
    db: AsyncSession = Depends(get_db),
) -> dict:
    analysis = await TamperService.get(db, analysis_id)
    if analysis.cleaned_file_path:
        try:
            os.remove(analysis.cleaned_file_path)
        except FileNotFoundError:
            pass
    await db.delete(analysis)
    return {"message": "Analysis deleted."}
