from typing import Any

from pydantic import BaseModel, Field, field_validator


class TemplatePageOut(BaseModel):
    title: str
    slug: str
    sections: list[dict[str, Any]]


class TemplateOut(BaseModel):
    id: str
    name: str
    category: str
    description: str
    business_type: str
    tags: list[str]
    notes: list[str]
    theme: dict[str, Any]
    pages: list[TemplatePageOut]


class UseTemplate(BaseModel):
    """Create a new project from a template."""

    name: str | None = Field(default=None, max_length=100)
    description: str = Field(default="", max_length=2000)

    @field_validator("name")
    @classmethod
    def _blank_is_none(cls, v: str | None) -> str | None:
        v = v.strip() if v else None
        return v or None


class ApplyTemplate(BaseModel):
    """Put a template into a project that already exists."""

    project_id: int
    replace_existing: bool = False
