"""Small, dependency-free hardening middleware.

* Security headers on every response.
* Cross-site request blocking for state-changing requests (defence in depth on top of the
  SameSite=Lax session cookie).
* A cap on request body size.
"""

from urllib.parse import urlparse

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
MAX_BODY_BYTES = 2 * 1024 * 1024  # a whole site is far smaller than this
DOC_PATHS = ("/docs", "/redoc", "/openapi.json")

BASE_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}
API_CSP = "default-src 'none'; frame-ancestors 'none'"
# For the website pages when this server delivers the frontend. Inline styles are needed
# because generated sites set colours with style attributes; scripts must come from us.
APP_CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' https: data:; font-src 'self' data:; connect-src 'self'; "
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
)


def _origin_allowed(origin: str, host: str | None, allowed: list[str]) -> bool:
    if origin in allowed:
        return True
    # Same site as the page that is being asked (e.g. the frontend proxies /api to us).
    parsed = urlparse(origin)
    return bool(host) and parsed.netloc.lower() == host.lower()


class _TooLarge(BaseException):  # BaseException so frameworks that catch Exception do not swallow it
    pass


class BodyLimitMiddleware:
    """Stops request bodies above MAX_BODY_BYTES, also when no Content-Length is sent (chunked)."""

    def __init__(self, app, max_bytes: int = MAX_BODY_BYTES) -> None:
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in UNSAFE_METHODS:
            return await self.app(scope, receive, send)
        seen = 0
        started = False

        async def limited_receive():
            nonlocal seen
            message = await receive()
            if message["type"] == "http.request":
                seen += len(message.get("body", b""))
                if seen > self.max_bytes:
                    raise _TooLarge
            return message

        async def tracking_send(message):
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, limited_receive, tracking_send)
        except _TooLarge:
            if not started:
                await _deny(413, "Request is too large")(scope, receive, send)


def install_hardening(app: FastAPI, allowed_origins: list[str]) -> None:
    app.add_middleware(BodyLimitMiddleware)

    @app.middleware("http")
    async def harden(request: Request, call_next):
        if request.method in UNSAFE_METHODS:
            origin = request.headers.get("origin")
            if origin and not _origin_allowed(origin, request.headers.get("host"), allowed_origins):
                return _deny(403, "Cross-site request blocked")
            length = request.headers.get("content-length")
            if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
                return _deny(413, "Request is too large")

        response = await call_next(request)
        for key, value in BASE_HEADERS.items():
            response.headers.setdefault(key, value)
        path = request.url.path
        if path.startswith("/api"):
            response.headers.setdefault("Cache-Control", "no-store")
            if not path.startswith(DOC_PATHS):
                response.headers.setdefault("Content-Security-Policy", API_CSP)
        else:
            response.headers.setdefault("Content-Security-Policy", APP_CSP)
        return response


def _deny(status_code: int, message: str) -> JSONResponse:
    response = JSONResponse({"detail": message}, status_code=status_code)
    for key, value in BASE_HEADERS.items():
        response.headers[key] = value
    return response
