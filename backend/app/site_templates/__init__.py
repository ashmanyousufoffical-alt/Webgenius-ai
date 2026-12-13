from .base import SiteTemplate
from .catalog import TEMPLATES as _CLASSIC
from .catalog_modern import MODERN_TEMPLATES

# Newer, more distinctive looks first.
TEMPLATES = [*MODERN_TEMPLATES, *_CLASSIC]

_BY_ID = {t.id: t for t in TEMPLATES}


def get_template(template_id: str) -> SiteTemplate | None:
    return _BY_ID.get(template_id)


__all__ = ["SiteTemplate", "TEMPLATES", "get_template"]
