"""Application configuration, loaded from environment variables / .env."""

from functools import lru_cache
from pathlib import Path

from urllib.parse import urlparse

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[3]
INSECURE_DEFAULT_SECRET = "change-me-in-development-only"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    secret_key: str = INSECURE_DEFAULT_SECRET
    database_url: str = "sqlite:///./backend/data/webgenius.db"
    # Set SERVE_FRONTEND=true to let this server also deliver the built website (frontend/dist),
    # which is how the single-container deployment works. Off for normal local development.
    serve_frontend: bool = False
    frontend_dist: str = ""
    # Public sites can switch sign-ups off with ALLOW_REGISTRATION=false.
    allow_registration: bool = True
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    ai_provider: str = "mock"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "qwen2.5:1.5b"
    ollama_timeout_seconds: int = 120
    # Ollama has no authentication, so by default we only talk to one on this machine.
    allow_remote_ollama: bool = False

    @field_validator("database_url")
    @classmethod
    def _normalise_database_url(cls, v: str) -> str:
        """Hosting providers hand out postgres:// or postgresql:// URLs; SQLAlchemy needs a driver name."""
        v = v.strip()
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v[len(prefix):]
        return v

    @property
    def frontend_dist_path(self) -> Path:
        return Path(self.frontend_dist) if self.frontend_dist else REPO_ROOT / "frontend" / "dist"

    @model_validator(mode="after")
    def _ollama_must_be_local(self) -> "Settings":
        host = (urlparse(self.ollama_base_url).hostname or "").lower()
        if host not in {"127.0.0.1", "localhost", "::1"} and not self.allow_remote_ollama:
            raise ValueError(
                "OLLAMA_BASE_URL must point to this machine (127.0.0.1 / localhost). "
                "Ollama has no login, so it must not be exposed. "
                "Set ALLOW_REMOTE_OLLAMA=true only if you understand the risk."
            )
        return self

    @field_validator("ai_provider")
    @classmethod
    def _known_provider(cls, v: str) -> str:
        v = v.strip().lower()
        if v not in {"mock", "ollama"}:
            raise ValueError("AI_PROVIDER must be 'mock' or 'ollama'")
        return v

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    def validate_for_runtime(self) -> None:
        """Refuse to start in production with the placeholder secret."""
        if self.is_production and self.secret_key == INSECURE_DEFAULT_SECRET:
            raise RuntimeError("SECRET_KEY must be set to a strong value in production")


@lru_cache
def get_settings() -> Settings:
    return Settings()
