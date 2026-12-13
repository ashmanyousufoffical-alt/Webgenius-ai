"""Serve the built frontend (single-container deployment). Off unless SERVE_FRONTEND=true."""

import mimetypes
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse, Response


def install_frontend(app: FastAPI, dist: Path) -> None:
    dist = dist.resolve()
    index = dist / "index.html"
    if not index.is_file():
        raise RuntimeError(f"SERVE_FRONTEND is on but {index} does not exist. Run `npm run build` in frontend first.")

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str) -> Response:
        if path == "api" or path.startswith("api/"):
            return JSONResponse({"detail": "Not Found"}, status_code=404)
        candidate = (dist / path).resolve()
        # Never leave the dist folder, whatever the URL says ("..", encoded slashes, symlinks).
        if path and candidate.is_file() and candidate.is_relative_to(dist):
            headers = {"Cache-Control": "public, max-age=31536000, immutable"} if path.startswith("assets/") else {"Cache-Control": "no-cache"}
            return FileResponse(candidate, media_type=mimetypes.guess_type(candidate.name)[0], headers=headers)
        if "." in path.rsplit("/", 1)[-1]:  # a missing file (image, script...) is a real 404
            raise HTTPException(404, "Not Found")
        return FileResponse(index, media_type="text/html", headers={"Cache-Control": "no-cache"})  # app routes
