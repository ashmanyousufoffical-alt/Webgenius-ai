from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import account, ai, auth, export, health, pages, projects, templates
from app.core.config import get_settings
from app.core.middleware import install_hardening
from app.core.spa import install_frontend


def create_app() -> FastAPI:
    settings = get_settings()
    settings.validate_for_runtime()

    # Interactive API docs are handy locally but are not needed (or wanted) in production.
    docs = {} if not settings.is_production else {"docs_url": None, "redoc_url": None, "openapi_url": None}
    app = FastAPI(title="WebGenius AI", version="0.1.0", **docs)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )
    install_hardening(app, settings.cors_origin_list)
    app.include_router(health.router, prefix="/api")
    app.include_router(auth.router, prefix="/api")
    app.include_router(account.router, prefix="/api")
    app.include_router(projects.router, prefix="/api")
    app.include_router(pages.router, prefix="/api")
    app.include_router(ai.router, prefix="/api")
    app.include_router(templates.router, prefix="/api")
    app.include_router(export.router, prefix="/api")
    if settings.serve_frontend:  # must come last: it answers every other address
        install_frontend(app, settings.frontend_dist_path)
    return app


app = create_app()
