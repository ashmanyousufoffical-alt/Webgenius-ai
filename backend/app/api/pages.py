from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.project import Page, Project
from app.models.user import User
from app.schemas.project import PageOut, PageUpdate

router = APIRouter(prefix="/pages", tags=["pages"])


def get_owned_page(db: Session, page_id: int, user: User) -> Page:
    page = db.scalar(
        select(Page)
        .join(Project, Page.project_id == Project.id)
        .where(Page.id == page_id, Project.user_id == user.id)
    )
    if page is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Page not found")
    return page


@router.get("/{page_id}", response_model=PageOut)
def get_page(
    page_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Page:
    return get_owned_page(db, page_id, user)


@router.put("/{page_id}", response_model=PageOut)
def update_page(
    page_id: int,
    body: PageUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Page:
    page = get_owned_page(db, page_id, user)
    if body.title is not None:
        page.title = body.title
    if body.content is not None:
        page.content = body.content
    # Editing a page counts as editing the project ("last edited" on the dashboard).
    page.project.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(page)
    return page
