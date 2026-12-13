import time
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import service
from app.ai.errors import AIError
from app.ai.providers import AIProvider, get_provider
from app.ai.spec import WebsiteSpec
from app.api.deps import get_current_user
from app.api.pages import get_owned_page
from app.api.projects import get_owned_project
from app.core.database import get_db
from app.core.rate_limit import generation_limiter
from app.models.generation import Generation
from app.models.project import Page, Project
from app.models.user import User
from app.schemas.ai import (
    AIStatusOut,
    GenerateRequest,
    GenerationInput,
    GenerationResult,
    ImproveSectionRequest,
    ImproveSectionResult,
    ProviderStatusOut,
    RegenerateRequest,
)
from app.schemas.project import ProjectOut

router = APIRouter(prefix="/ai", tags=["ai"])


def _enforce_rate_limit(user: User) -> None:
    key = f"user:{user.id}"
    if generation_limiter.is_blocked(key):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "You are generating too quickly. Please wait a few minutes and try again.",
        )
    generation_limiter.record(key)


def _has_content(project: Project) -> bool:
    return any(page.content.get("sections") for page in project.pages)


def _record(
    db: Session,
    *,
    project_id: int,
    kind: str,
    provider: AIProvider,
    request: dict[str, Any],
    started: float,
    result: dict[str, Any] | None = None,
    warnings: list[str] | None = None,
    error: str | None = None,
) -> Generation:
    generation = Generation(
        project_id=project_id,
        kind=kind,
        provider=provider.name,
        model=provider.model,
        status="failed" if error else "succeeded",
        request=request,
        result=result,
        warnings=warnings or [],
        error=error,
        duration_ms=int((time.monotonic() - started) * 1000),
    )
    db.add(generation)
    return generation


def _apply_spec(project: Project, spec: WebsiteSpec) -> None:
    """Replace the project's theme and pages with the generated site."""
    project.theme = spec.theme.model_dump(mode="json")
    project.pages = [
        Page(title=p.title, slug=p.slug, position=i, content={"sections": [s.model_dump(mode="json") for s in p.sections]})
        for i, p in enumerate(spec.pages)
    ]
    project.updated_at = datetime.now(timezone.utc)


def _run_generation(
    db: Session, project: Project, req: GenerationInput, provider: AIProvider, kind: str
) -> GenerationResult:
    started = time.monotonic()
    request_json = req.model_dump(mode="json")
    try:
        spec, warnings = service.generate_website(req, provider)
    except AIError as e:
        _record(db, project_id=project.id, kind=kind, provider=provider, request=request_json,
                started=started, error=str(e))
        db.commit()
        raise HTTPException(e.http_status, str(e)) from e

    _apply_spec(project, spec)
    generation = _record(
        db, project_id=project.id, kind=kind, provider=provider, request=request_json,
        started=started, result=spec.model_dump(mode="json"), warnings=warnings,
    )
    db.commit()
    db.refresh(project)
    db.refresh(generation)
    return GenerationResult(
        generation_id=generation.id,
        provider=provider.name,
        model=provider.model,
        is_real_ai=provider.is_real_ai,
        warnings=warnings,
        project=ProjectOut.model_validate(project),
    )


@router.get("/status", response_model=AIStatusOut)
def ai_status(user: User = Depends(get_current_user)) -> AIStatusOut:
    from app.core.config import get_settings

    providers = []
    for name in ("mock", "ollama"):
        provider = get_provider(name)
        result = provider.status()
        providers.append(
            ProviderStatusOut(
                name=provider.name,
                label=provider.label,
                is_real_ai=provider.is_real_ai,
                state=result.state,
                message=result.message,
                model=provider.model,
            )
        )
    return AIStatusOut(default_provider=get_settings().ai_provider, providers=providers)


@router.post("/generate", response_model=GenerationResult)
def generate(
    body: GenerateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> GenerationResult:
    project = get_owned_project(db, body.project_id, user)
    if _has_content(project) and not body.replace_existing:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "This website already has content. Generating again will replace it. "
            "Confirm to replace it.",
        )
    _enforce_rate_limit(user)
    req = GenerationInput.model_validate(body.model_dump(include=set(GenerationInput.model_fields)))
    return _run_generation(db, project, req, get_provider(body.provider), "generate")


@router.post("/regenerate", response_model=GenerationResult)
def regenerate(
    body: RegenerateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> GenerationResult:
    project = get_owned_project(db, body.project_id, user)
    last = db.scalar(
        select(Generation)
        .where(
            Generation.project_id == project.id,
            Generation.status == "succeeded",
            Generation.kind.in_(["generate", "regenerate"]),
        )
        .order_by(Generation.created_at.desc(), Generation.id.desc())
        .limit(1)
    )
    if last is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "There is nothing to regenerate yet. Generate a website first."
        )
    _enforce_rate_limit(user)
    req = GenerationInput.model_validate(last.request)
    return _run_generation(db, project, req, get_provider(body.provider), "regenerate")


@router.post("/improve-section", response_model=ImproveSectionResult)
def improve_section(
    body: ImproveSectionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ImproveSectionResult:
    page = get_owned_page(db, body.page_id, user)
    section = next(
        (s for s in page.content.get("sections", []) if isinstance(s, dict) and s.get("id") == body.section_id),
        None,
    )
    if section is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Section not found")

    _enforce_rate_limit(user)
    provider = get_provider(body.provider)
    project = page.project
    context = {
        "name": project.name,
        "business_type": project.business_type,
        "description": project.description[:500],
    }
    started = time.monotonic()
    request_json = body.model_dump(mode="json")
    try:
        improved, warnings = service.improve_section(section, body.instruction, provider, context)
    except AIError as e:
        _record(db, project_id=project.id, kind="improve_section", provider=provider,
                request=request_json, started=started, error=str(e))
        db.commit()
        raise HTTPException(e.http_status, str(e)) from e

    # The suggestion is returned, not saved: the editor decides whether to apply it.
    _record(db, project_id=project.id, kind="improve_section", provider=provider,
            request=request_json, started=started, result=improved, warnings=warnings)
    db.commit()
    return ImproveSectionResult(
        section=improved, provider=provider.name, is_real_ai=provider.is_real_ai, warnings=warnings
    )
