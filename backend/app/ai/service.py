"""Glue between providers (untrusted) and the validated website spec."""

from typing import Any

from pydantic import ValidationError

from app.ai.builder import build_site
from app.ai.copy import fallback_deck, parse_copy_lenient
from app.ai.errors import AIInvalidResponse
from app.ai.providers.base import AIProvider
from app.ai.spec import WebsiteSpec, parse_section
from app.schemas.ai import GenerationInput


def generate_website(req: GenerationInput, provider: AIProvider) -> tuple[WebsiteSpec, list[str]]:
    """Ask the provider for text, then build and validate the full site. Returns (spec, notes)."""
    fallback = fallback_deck(req)
    raw = provider.generate_copy(req, fallback.model_dump())
    deck, warnings = parse_copy_lenient(raw, fallback)
    spec, build_warnings = build_site(req, deck)
    return spec, [*warnings, *build_warnings]


def improve_section(
    section: dict[str, Any],
    instruction: str,
    provider: AIProvider,
    context: dict[str, str],
) -> tuple[dict[str, Any], list[str]]:
    """Rewrite one section's text. The id, type, variant and style always stay as they were."""
    new_content = provider.improve_section_content(section, instruction, context)
    if not isinstance(new_content, dict):
        raise AIInvalidResponse("The AI did not return a section.")

    try:
        parsed = parse_section({**section, "content": new_content})
    except ValidationError as e:
        raise AIInvalidResponse(
            "The AI's rewrite did not match this section's structure, so it was discarded."
        ) from e

    result = parsed.model_dump(mode="json")
    warnings: list[str] = []
    # Compare against the original in the same normalised form (defaults filled in).
    try:
        original_content = parse_section(section).model_dump(mode="json")["content"]
    except ValidationError:
        original_content = section["content"]
    if not provider.is_real_ai and result["content"] == original_content:
        warnings.append(
            "The sample generator is not AI and can only shorten text. "
            "Use Ollama for other kinds of edits."
        )
    return result, warnings
