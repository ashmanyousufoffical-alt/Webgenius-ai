# One container: builds the website, then runs the API and serves the website from the same address.
# NOT TESTED by the author (no Docker available while writing it). See docs/DEPLOY.md.

FROM node:22-slim AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install -r backend/requirements.txt
COPY backend backend
COPY --from=web /app/frontend/dist frontend/dist
ENV APP_ENV=production SERVE_FRONTEND=true FRONTEND_DIST=/app/frontend/dist
RUN useradd --create-home app && chown -R app /app
USER app
WORKDIR /app/backend
EXPOSE 8000
# Migrations run on every start (safe to repeat). Hosts pass the port in $PORT.
# --proxy-headers makes rate limits use each visitor's real address instead of the host's proxy.
CMD ["sh", "-c", "python -m alembic upgrade head && exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips '*'"]
