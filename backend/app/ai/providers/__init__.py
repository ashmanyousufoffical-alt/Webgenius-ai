from app.ai.providers.base import AIProvider, ProviderStatus
from app.ai.providers.mock import MockProvider
from app.ai.providers.ollama import OllamaProvider
from app.core.config import Settings, get_settings


def get_provider(name: str | None = None, settings: Settings | None = None) -> AIProvider:
    """Return the provider called `name` (or the configured default).

    To add another local model later, implement AIProvider and register it here.
    """
    settings = settings or get_settings()
    name = name or settings.ai_provider
    if name == "mock":
        return MockProvider()
    if name == "ollama":
        return OllamaProvider(
            base_url=settings.ollama_base_url,
            model=settings.ollama_model,
            timeout=float(settings.ollama_timeout_seconds),
        )
    raise ValueError(f"Unknown AI provider: {name}")


__all__ = ["AIProvider", "MockProvider", "OllamaProvider", "ProviderStatus", "get_provider"]
