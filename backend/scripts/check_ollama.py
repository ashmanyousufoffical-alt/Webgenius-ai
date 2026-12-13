"""Check that WebGenius AI can really talk to your local Ollama.

Run from the backend folder, with the virtualenv active:

    python scripts/check_ollama.py

It does not touch the database. Exit code 0 means everything works.
"""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ai import service  # noqa: E402
from app.ai.errors import AIError  # noqa: E402
from app.ai.providers import get_provider  # noqa: E402
from app.core.config import get_settings  # noqa: E402
from app.schemas.ai import GenerationInput  # noqa: E402


def main() -> int:
    settings = get_settings()
    provider = get_provider("ollama", settings)
    print(f"Ollama URL : {settings.ollama_base_url}")
    print(f"Model      : {settings.ollama_model}")
    print(f"Timeout    : {settings.ollama_timeout_seconds}s\n")

    status = provider.status()
    print(f"[1/2] Status: {status.state}\n      {status.message}\n")
    if status.state != "ready":
        return 1

    req = GenerationInput(
        business_name="Sweet Crumb",
        business_type="bakery",
        description=(
            "Modern bakery website with a purple and cream color palette, a hero section, "
            "product gallery, about section, testimonials, contact information, and WhatsApp ordering."
        ),
        colors="purple and cream",
    )
    print("[2/2] Generating a sample website (a small model can take a minute)...")
    started = time.monotonic()
    try:
        spec, warnings = service.generate_website(req, provider)
    except AIError as e:
        print(f"\nFAILED after {time.monotonic() - started:.1f}s: {e}")
        return 1

    print(f"\nSUCCESS in {time.monotonic() - started:.1f}s. The answer passed validation.")
    home = spec.pages[0]
    hero = next(s for s in home.sections if s.type == "hero")
    about = next(s for s in home.sections if s.type == "about")
    print(f"  Headline : {hero.content.heading}")
    print(f"  Subtitle : {hero.content.subheading}")
    print(f"  About    : {about.content.body[:160]}")
    ai_fallbacks = [w for w in warnings if "AI did not provide" in w]
    if ai_fallbacks:
        print("\nThe model skipped some fields (default text was used for them):")
        for w in ai_fallbacks:
            print(f"  - {w}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
