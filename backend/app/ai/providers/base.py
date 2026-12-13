from dataclasses import dataclass
from typing import Any, Literal, Protocol

from app.schemas.ai import GenerationInput


@dataclass(frozen=True)
class ProviderStatus:
    state: Literal["ready", "unavailable", "model_missing"]
    message: str


class AIProvider(Protocol):
    """What the rest of the app needs from an AI backend.

    Providers return raw, untrusted data. The service layer validates everything.
    """

    name: Literal["mock", "ollama"]
    label: str
    is_real_ai: bool
    model: str | None

    def status(self) -> ProviderStatus:
        """Cheap check of whether this provider can be used right now."""
        ...

    def generate_copy(self, req: GenerationInput, fallback: dict[str, Any]) -> dict[str, Any]:
        """Return website text as a dict shaped like CopyDeck."""
        ...

    def improve_section_content(
        self, section: dict[str, Any], instruction: str, context: dict[str, str]
    ) -> dict[str, Any]:
        """Return a new `content` dict for the section, following the instruction."""
        ...
