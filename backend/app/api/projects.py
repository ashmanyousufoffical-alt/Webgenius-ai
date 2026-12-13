from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.project import Page, Project, empty_page_content
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])

MAX_PROJECTS_PER_USER = 100


def get_owned_project(db: Session, project_id: int, user: User) -> Project:
    """Load a project only if it belongs to `user`. Other users' projects look like 404s."""
    project = db.scalar(
        select(Project)
        .options(selectinload(Project.pages))
        .where(Project.id == project_id, Project.user_id == user.id)
    )
    if project is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return project


@router.get("", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[Project]:
    return list(
        db.scalars(
            select(Project)
            .options(selectinload(Project.pages))
            .where(Project.user_id == user.id)
            .order_by(Project.updated_at.desc(), Project.id.desc())
        )
    )


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    body: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Project:
    count = db.scalar(select(func.count()).select_from(Project).where(Project.user_id == user.id))
    if (count or 0) >= MAX_PROJECTS_PER_USER:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"You have reached the limit of {MAX_PROJECTS_PER_USER} projects",
        )
    project = Project(
        user_id=user.id,
        name=body.name,
        business_type=body.business_type,
        description=body.description,
        pages=[Page(title="Home", slug="home", position=0, content=empty_page_content())],
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Project:
    return get_owned_project(db, project_id, user)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    body: ProjectUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Project:
    project = get_owned_project(db, project_id, user)
    for field, value in body.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(project, field, value)
    if body.theme is not None:
        project.theme = body.theme.model_dump()  # store every colour, not only the ones sent
    db.commit()
    db.refresh(project)
    return project


@router.post("/{project_id}/duplicate", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def duplicate_project(
    project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Project:
    source = get_owned_project(db, project_id, user)
    count = db.scalar(select(func.count()).select_from(Project).where(Project.user_id == user.id))
    if (count or 0) >= MAX_PROJECTS_PER_USER:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"You have reached the limit of {MAX_PROJECTS_PER_USER} projects",
        )
    suffix = " (copy)"
    copy = Project(
        user_id=user.id,
        name=source.name[: 100 - len(suffix)] + suffix,
        business_type=source.business_type,
        description=source.description,
        pages=[
            Page(
                title=p.title,
                slug=p.slug,
                position=p.position,
                content=_deep_copy(p.content),
            )
            for p in source.pages
        ],
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return copy


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Response:
    project = get_owned_project(db, project_id, user)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _deep_copy(content: dict) -> dict:
    import copy

    return copy.deepcopy(content)
