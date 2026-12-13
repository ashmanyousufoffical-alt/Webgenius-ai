import copy
import re
from typing import Any

from app.ai.providers.base import ProviderStatus
from app.schemas.ai import GenerationInput


def _first_sentence(text: str) -> str:
    """The first sentence of `text`, or `text` itself when it is only one sentence."""
    match = re.match(r"(.+?[.!?])\s+\S", text.strip())
    return match.group(1) if match else text


def _shorten(value: Any) -> Any:
    """Keep only the first sentence of every multi-sentence text value (recursively)."""
    if isinstance(value, str):
        return _first_sentence(value)
    if isinstance(value, list):
        return [_shorten(v) for v in value]
    if isinstance(value, dict):
        return {k: _shorten(v) if k not in {"href", "icon", "url", "image_url"} else v for k, v in value.items()}
    return value


class MockProvider:
    """Offline stand-in for development and tests. It is NOT artificial intelligence.

    It returns ready-made sample text for the chosen business type and understands one edit
    instruction ("shorter"). The API and UI always label its output as sample content.
    """

    name = "mock"
    label = "Sample generator (not AI)"
    is_real_ai = False
    model = None

    def status(self) -> ProviderStatus:
        return ProviderStatus(
            "ready",
            "Always available. Produces ready-made sample content, not real AI output.",
        )

    def generate_copy(self, req: GenerationInput, fallback: dict[str, Any]) -> dict[str, Any]:
        return copy.deepcopy(fallback)

    def improve_section_content(
        self, section: dict[str, Any], instruction: str, context: dict[str, str]
    ) -> dict[str, Any]:
        content = copy.deepcopy(section["content"])
        if re.search(r"\b(short|shorter|shorten|brief|concise)\b", instruction.lower()):
            return _shorten(content)
        return content
