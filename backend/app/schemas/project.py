import json
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from app.ai.spec import PageBody, Theme
from app.schemas.common import UTCDateTime

BusinessType = Literal[
    "business",
    "bakery",
    "restaurant",
    "portfolio",
    "agency",
    "ecommerce",
    "education",
    "blog",
    "personal",
    "other",
]

MAX_PAGE_CONTENT_BYTES = 1_000_000


def _clean_name(v: str) -> str:
    v = v.strip()
    if not v:
        raise ValueError("Name cannot be blank")
    return v


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    business_type: BusinessType = "business"
    description: str = Field(default="", max_length=2000)

    _name = field_validator("name")(_clean_name)


class ProjectUpdate(BaseModel):
    """Partial update: only the fields that are sent are changed."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    business_type: BusinessType | None = None
    description: str | None = Field(default=None, max_length=2000)
    theme: Theme | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str | None) -> str | None:
        return None if v is None else _clean_name(v)


class PageSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    position: int


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    business_type: str
    description: str
    theme: dict[str, Any] | None = None
    created_at: UTCDateTime
    updated_at: UTCDateTime
    pages: list[PageSummary]


class PageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    title: str
    slug: str
    position: int
    content: dict[str, Any]
    updated_at: UTCDateTime


class PageUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=100)
    content: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def _title(cls, v: str | None) -> str | None:
        return None if v is None else _clean_name(v)

    @field_validator("content")
    @classmethod
    def _content_valid(cls, v: dict[str, Any] | None) -> dict[str, Any] | None:
        """Only well-formed, approved sections can be saved, whoever sends them."""
        if v is None:
            return v
        if len(json.dumps(v)) > MAX_PAGE_CONTENT_BYTES:
            raise ValueError("Page content is too large")
        try:
            return PageBody.model_validate(v).model_dump(mode="json")
        except ValidationError as e:
            first = e.errors()[0]
            where = ".".join(str(p) for p in first["loc"])
            raise ValueError(f"Invalid page content at '{where}': {first['msg']}") from None
