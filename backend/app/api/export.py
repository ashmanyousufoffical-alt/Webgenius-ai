from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.projects import get_owned_project
from app.core.database import get_db
from app.core.rate_limit import export_limiter
from app.export.exporter import ExportError, ExportFormat, ExportResult, build_export
from app.models.user import User

router = APIRouter(prefix="/export", tags=["export"])


def _build(db: Session, project_id: int, fmt: ExportFormat, user: User) -> ExportResult:
    key = f"export:{user.id}"
    if export_limiter.is_blocked(key):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many exports. Please wait a few minutes.")
    export_limiter.record(key)
    project = get_owned_project(db, project_id, user)  # other users' projects look like 404s
    pages = [(p.title, p.slug, p.content) for p in project.pages]
    try:
        return build_export(fmt, project.name, project.description or "", project.theme, pages)
    except ExportError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc


@router.get("/{project_id}/summary")
def export_summary(
    project_id: int,
    format: ExportFormat = Query("html"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    """What an export would contain, so the app can show it before the person downloads."""
    result = _build(db, project_id, format, user)
    try:
        size = len(result.to_zip())
    except ExportError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc
    return {
        "format": result.format,
        "archive_name": result.archive_name,
        "size_bytes": size,
        "pages": result.pages,
        "files": sorted(result.files),
        "warnings": result.warnings,
    }


@router.get("/{project_id}")
def download_export(
    project_id: int,
    format: ExportFormat = Query("html"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    """Download the site as a ZIP. Read-only: nothing is stored or published."""
    result = _build(db, project_id, format, user)
    try:
        data = result.to_zip()
    except ExportError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from exc
    return Response(
        content=data,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{result.archive_name}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
