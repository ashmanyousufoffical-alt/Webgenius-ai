from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.ai.spec import SectionType
from app.schemas.project import BusinessType, ProjectOut

ProviderName = Literal["mock", "ollama"]
DesignStyle = Literal["modern", "minimal", "elegant", "playful", "bold", "professional"]


class GenerationInput(BaseModel):
    """What the user tells the generator about the website they want."""

    # Strip before length checks, so "   " counts as empty and is rejected with a 422.
    model_config = ConfigDict(str_strip_whitespace=True)

    business_name: str = Field(min_length=1, max_length=100)
    business_type: BusinessType = "business"
    description: str = Field(min_length=10, max_length=2000)
    colors: str = Field(default="", max_length=100)
    style: DesignStyle = "modern"
    pages: list[str] = Field(default_factory=lambda: ["Home"], max_length=6)
    sections: list[SectionType] = Field(default_factory=list, max_length=13)
    instructions: str = Field(default="", max_length=1000)

    @field_validator("pages")
    @classmethod
    def _clean_pages(cls, v: list[str]) -> list[str]:
        cleaned = [p.strip()[:40] for p in v if p and p.strip()]
        return cleaned or ["Home"]


class GenerateRequest(GenerationInput):
    project_id: int
    provider: ProviderName | None = None
    replace_existing: bool = False


class RegenerateRequest(BaseModel):
    project_id: int
    provider: ProviderName | None = None


class ImproveSectionRequest(BaseModel):
    page_id: int
    section_id: str = Field(min_length=1, max_length=40)
    instruction: str = Field(min_length=1, max_length=500)
    provider: ProviderName | None = None


class GenerationResult(BaseModel):
    generation_id: int
    provider: ProviderName
    model: str | None
    is_real_ai: bool
    warnings: list[str]
    project: ProjectOut


class ImproveSectionResult(BaseModel):
    section: dict[str, Any]
    provider: ProviderName
    is_real_ai: bool
    warnings: list[str]


class ProviderStatusOut(BaseModel):
    name: ProviderName
    label: str
    is_real_ai: bool
    state: Literal["ready", "unavailable", "model_missing"]
    message: str
    model: str | None = None


class AIStatusOut(BaseModel):
    default_provider: ProviderName
    providers: list[ProviderStatusOut]
