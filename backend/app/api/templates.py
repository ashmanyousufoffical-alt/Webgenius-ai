from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.projects import MAX_PROJECTS_PER_USER, get_owned_project
from app.core.database import get_db
from app.models.project import Page, Project
from app.models.user import User
from app.schemas.project import ProjectOut
from app.schemas.template import ApplyTemplate, TemplateOut, TemplatePageOut, UseTemplate
from app.site_templates import TEMPLATES, SiteTemplate, get_template

router = APIRouter(prefix="/templates", tags=["templates"])


def _out(t: SiteTemplate) -> TemplateOut:
    spec = t.spec
    return TemplateOut(
        id=t.id, name=t.name, category=t.category, description=t.description,
        business_type=t.business_type, tags=t.tags, notes=t.notes,
        theme=spec.theme.model_dump(mode="json"),
        pages=[
            TemplatePageOut(title=p.title, slug=p.slug, sections=[s.model_dump(mode="json") for s in p.sections])
            for p in spec.pages
        ],
    )


def _pages(t: SiteTemplate) -> list[Page]:
    """Fresh page rows holding the template's validated content."""
    return [
        Page(title=p.title, slug=p.slug, position=i, content={"sections": [s.model_dump(mode="json") for s in p.sections]})
        for i, p in enumerate(t.spec.pages)
    ]


def _find(template_id: str) -> SiteTemplate:
    t = get_template(template_id)
    if t is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")
    return t


# Browsing needs no account, so visitors can see what is on offer before signing up.
@router.get("", response_model=list[TemplateOut])
def list_templates() -> list[TemplateOut]:
    return [_out(t) for t in TEMPLATES]


@router.get("/{template_id}", response_model=TemplateOut)
def get_one(template_id: str) -> TemplateOut:
    return _out(_find(template_id))


@router.post("/{template_id}/use", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def use_template(
    template_id: str, body: UseTemplate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Project:
    t = _find(template_id)
    count = db.scalar(select(func.count()).select_from(Project).where(Project.user_id == user.id))
    if (count or 0) >= MAX_PROJECTS_PER_USER:
        raise HTTPException(status.HTTP_409_CONFLICT, f"You have reached the limit of {MAX_PROJECTS_PER_USER} projects")
    project = Project(
        user_id=user.id, name=body.name or t.name, business_type=t.business_type,
        description=body.description, theme=t.spec.theme.model_dump(mode="json"), pages=_pages(t),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.post("/{template_id}/apply", response_model=ProjectOut)
def apply_template(
    template_id: str, body: ApplyTemplate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Project:
    t = _find(template_id)
    project = get_owned_project(db, body.project_id, user)
    if any(p.content.get("sections") for p in project.pages) and not body.replace_existing:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "This project already has content. Confirm that you want to replace it.",
        )
    project.theme = t.spec.theme.model_dump(mode="json")
    project.pages = _pages(t)
    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)
    return project
