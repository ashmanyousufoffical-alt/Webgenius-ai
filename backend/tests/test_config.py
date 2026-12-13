import pytest

from app.core.config import INSECURE_DEFAULT_SECRET, Settings


def test_cors_origins_are_split_and_trimmed():
    s = Settings(cors_origins="http://a.test, http://b.test ,")
    assert s.cors_origin_list == ["http://a.test", "http://b.test"]


def test_unknown_ai_provider_rejected():
    with pytest.raises(ValueError):
        Settings(ai_provider="openai")


def test_production_rejects_placeholder_secret():
    s = Settings(app_env="production", secret_key=INSECURE_DEFAULT_SECRET)
    with pytest.raises(RuntimeError):
        s.validate_for_runtime()


def test_production_accepts_real_secret():
    Settings(app_env="production", secret_key="x" * 48).validate_for_runtime()
