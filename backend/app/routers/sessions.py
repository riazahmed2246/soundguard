"""
app/routers/sessions.py

Endpoints for managing editor sessions.

  POST   /api/v1/sessions/                         Create a session for a file
  GET    /api/v1/sessions/{id}                     Get session + full operation history
  PATCH  /api/v1/sessions/{id}                     Update zoom / volume / mute / history_index
  DELETE /api/v1/sessions/{id}                     Delete session
  GET    /api/v1/sessions/by-file/{file_id}        List sessions for a file

  POST   /api/v1/sessions/{id}/operations          Push new operation (Cut, Silence, …)
  GET    /api/v1/sessions/{id}/operations          List all active operations
  POST   /api/v1/sessions/{id}/undo                Undo last operation
  POST   /api/v1/sessions/{id}/redo                Redo undone operation

  POST   /api/v1/sessions/{id}/export              Apply edits and export processed audio
  GET    /api/v1/sessions/{id}/exports             List export records for this session
"""
from fastapi import APIRouter, Depends, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.schemas import (
    EditOperationOut, ExportOut, ExportRequest,
    MessageResponse, OperationCreate,
    SessionCreate, SessionOut, SessionUpdate, SessionWithOperations,
)
from app.services.audio_service import ExportService, OperationService, SessionService

router = APIRouter(prefix="/sessions", tags=["Edit Sessions"])


# ─── Session CRUD ─────────────────────────────────────────────────

@router.post(
    "/",
    response_model=SessionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create an editing session",
    description=(
        "Call this when the editor page loads and a file has been selected. "
        "The returned session id is used for all subsequent operation and export calls."
    ),
)
async def create_session(
    data: SessionCreate,
    db: AsyncSession = Depends(get_db),
) -> SessionOut:
    session = await SessionService.create(db, data)
    return SessionOut.model_validate(session)


@router.get(
    "/by-file/{file_id}",
    response_model=list[SessionOut],
    summary="List sessions for a file",
)
async def sessions_for_file(
    file_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[SessionOut]:
    sessions = await SessionService.list_for_file(db, file_id)
    return [SessionOut.model_validate(s) for s in sessions]


@router.get(
    "/{session_id}",
    response_model=SessionWithOperations,
    summary="Get session with full operation history",
)
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> SessionWithOperations:
    session = await SessionService.get(db, session_id)
    return SessionWithOperations.model_validate(session)


@router.patch(
    "/{session_id}",
    response_model=SessionOut,
    summary="Update session state (zoom, volume, mute, history_index)",
    description="Send partial updates — omit any field you don't want to change.",
)
async def update_session(
    session_id: str,
    data: SessionUpdate,
    db: AsyncSession = Depends(get_db),
) -> SessionOut:
    session = await SessionService.update(db, session_id, data)
    return SessionOut.model_validate(session)


@router.delete(
    "/{session_id}",
    response_model=MessageResponse,
    summary="Delete a session and all its operations",
)
async def delete_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    await SessionService.delete(db, session_id)
    return MessageResponse(message="Session deleted.")


# ─── Operations ───────────────────────────────────────────────────

@router.post(
    "/{session_id}/operations",
    response_model=EditOperationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Push a new edit operation",
    description=(
        "Called whenever the user performs a toolbar action: Cut, Silence, Trim, etc. "
        "Any future branch in the undo stack is discarded first, mirroring the frontend reducer."
    ),
)
async def push_operation(
    session_id: str,
    data: OperationCreate,
    db: AsyncSession = Depends(get_db),
) -> EditOperationOut:
    op = await OperationService.push(db, session_id, data)
    return EditOperationOut.model_validate(op)


@router.get(
    "/{session_id}/operations",
    response_model=list[EditOperationOut],
    summary="List active operations (at or before current history_index)",
)
async def list_operations(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[EditOperationOut]:
    ops = await OperationService.list_active(db, session_id)
    return [EditOperationOut.model_validate(op) for op in ops]


@router.post(
    "/{session_id}/undo",
    response_model=SessionOut,
    summary="Undo the last operation",
    description="Decrements history_index. Returns 400 if nothing to undo.",
)
async def undo(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> SessionOut:
    session = await OperationService.undo(db, session_id)
    return SessionOut.model_validate(session)


@router.post(
    "/{session_id}/redo",
    response_model=SessionOut,
    summary="Redo the last undone operation",
    description="Increments history_index. Returns 400 if nothing to redo.",
)
async def redo(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> SessionOut:
    session = await OperationService.redo(db, session_id)
    return SessionOut.model_validate(session)


# ─── Export ───────────────────────────────────────────────────────

@router.post(
    "/{session_id}/export",
    response_model=ExportOut,
    status_code=status.HTTP_201_CREATED,
    summary="Export processed audio",
    description=(
        "Applies all active edit operations (cut, silence, trim) in sequence "
        "to produce a processed audio file. Returns metadata + download_url."
    ),
)
async def export_audio(
    session_id: str,
    data: ExportRequest,
    db: AsyncSession = Depends(get_db),
) -> ExportOut:
    # Inject session_id from path into the request body
    data.session_id = session_id

    # Retrieve the session to get the file_id
    session = await SessionService.get(db, session_id)
    export_rec = await ExportService.export(db, session.audio_file_id, data)

    return ExportOut(
        **{k: v for k, v in export_rec.__dict__.items() if not k.startswith("_")},
        download_url=f"/api/v1/exports/{export_rec.id}/download",
    )
