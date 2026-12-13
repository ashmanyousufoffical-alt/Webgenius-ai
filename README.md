# WebGenius AI

An AI-powered website builder: describe a site, generate a validated JSON
specification, edit it visually, and export a standalone website.

**Status: all 10 phases done.** Built so far: project foundation, landing page,
accounts and sessions, project create/duplicate/delete, settings pages, the AI
generator (sample generator + Ollama), the website renderer with a responsive
desktop/tablet/mobile preview, the visual editor (edit text, contact details, links,
colors and fonts; reorder, add, duplicate and delete sections; undo/redo; save;
"Improve with AI" suggestions), and the template library (21 starter sites, from classic to dark/futuristic you can
preview, then use for a new or an existing project), and export (download a finished site as a
static HTML/CSS/JS ZIP or as a React project ZIP). Phase 10 added a security review with automated checks, accessibility and link sweeps, and these docs. Not built yet: see "Known limitations" below.

## Structure

```
webgenius-ai/
├── backend/            FastAPI + SQLAlchemy + Alembic
│   ├── app/
│   │   ├── api/        route modules (health now; auth, projects, ai... later)
│   │   ├── core/       config, database
│   │   ├── models/     SQLAlchemy models (added from Phase 3)
│   │   └── main.py     app factory
│   ├── alembic/        migrations
│   └── tests/
├── frontend/           React + TypeScript + Vite + Tailwind
│   └── src/
└── .env.example
```

## Prerequisites

- Python 3.11+
- Node.js 20+

## Setup

```bash
cp .env.example .env

# Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
pytest
uvicorn app.main:app --reload --port 8000

# Frontend (second terminal)
cd frontend
npm install
npm run build
npm run dev
```

- API: http://127.0.0.1:8000/api/health
- App: http://localhost:5173

## Exporting a site

Open a project, click **Export** (project page or editor), choose a format and download the ZIP.
Nothing is published or uploaded; the file is created on demand and not stored.

- **Website (HTML, CSS, JS)**: one `.html` file per page, `css/styles.css`, `js/script.js` (mobile menu) and a README. No build step.
- **React project**: Vite + React + TypeScript + Tailwind. The content is `src/data/site.json`; the components are the same ones the editor preview uses. Run `npm install` then `npm run dev`.

Safety: all text is escaped, links are rebuilt from a few known shapes, file names in the ZIP are generated and checked (no `..`, absolute paths, backslashes or reserved names), and the exporter refuses content that does not pass the same validation as AI output.

Maintainers: the exporters mirror the editor's renderer. After changing `frontend/src/components/site/**`, `frontend/src/lib/siteSpec.ts` or `frontend/src/index.css`, run:

```bash
cd backend && python scripts/sync_react_template.py     # copies components into the React export template
cd ../frontend && npm run build:export-css              # rebuilds the static site's stylesheet
npm run build:export-icons                              # only if the icon set changed
```

A backend test fails if the React template falls out of date.

## Online edition (GitHub Pages, no server)

A browser-only build (`npm run build:static` in `frontend/`) stores projects in each visitor's browser and needs no
backend, database or login. It uses the sample generator (not AI). Setup, GitHub Pages and Google Search Console steps:
[docs/DEPLOY_PAGES.md](docs/DEPLOY_PAGES.md).

## Putting it online

See [docs/DEPLOY.md](docs/DEPLOY.md). Short version: GitHub only stores the code; to let other people use the site you need a host. The repository contains a `Dockerfile` and a Render `render.yaml`. An online copy uses the sample generator (Ollama stays on your computer). The Docker and Postgres parts were written without being able to run them, so check the list in that guide after the first deploy.

## Running the tests

```bash
cd backend && pytest                      # about 300 tests: API, security, templates, export
cd ../frontend && npx tsc --noEmit        # type check
npm run build                             # production build
```

Browser-level checks (Playwright) were run by hand during development; they are not part of the repo.

## Security notes

- Passwords are hashed with Argon2; sessions are random tokens stored hashed, sent in an HttpOnly, SameSite=Lax cookie (`Secure` when `APP_ENV=production`). Logging out or changing the password ends sessions on the server.
- State-changing requests from another origin are refused (on top of SameSite). The browser must use an address listed in `CORS_ORIGINS` (default `localhost:5173` and `127.0.0.1:5173`). Opening the app by another address, such as your LAN IP, shows "Cross-site request blocked": add that address to `CORS_ORIGINS` in `.env` and restart the backend.
- Other people's projects and pages answer 404, exactly like ids that do not exist. Login, sign-up, AI and export calls are rate limited (in memory, per process).
- Request bodies are capped at 2 MB, also when sent in chunks. Every API response has `nosniff`, `X-Frame-Options: DENY`, `no-store` and a locked-down CSP; API docs are disabled when `APP_ENV=production`.
- AI never returns code. It writes text only; a deterministic builder lays out the site, and everything is validated against a fixed schema of approved sections. Text is always escaped, links and image URLs are restricted to safe forms, and previews run in a sandboxed iframe without scripts.
- Ollama must stay on this machine (`OLLAMA_BASE_URL` is refused unless it is localhost). Do not run `ollama serve` bound to `0.0.0.0`.
- Production use needs `APP_ENV=production`, a strong `SECRET_KEY`, HTTPS and a shared rate-limit store; this project is built and tested for running locally.

### Known dependency advisories

`npm audit` reports problems in `vite` (dev server), `esbuild` (dev server), `react-router` and `zod`. Fixing them needs major-version upgrades (Vite 8, React Router 7, Zod 4) that were not installable or testable in the build environment, so they are left as they are on purpose. Why the risk is low here: the Vite/esbuild issues only matter if the dev server is reachable by other people (never start it with `--host`); the React Router issues concern server-side rendering and redirects built from untrusted input, which this app does not do (the login redirect only accepts paths inside the app); the Zod issue concerns validating huge arrays from untrusted JSON on the client. To upgrade later: `npm install vite@latest @vitejs/plugin-react@latest react-router-dom@latest zod@latest`, then fix any compile errors and re-run the checks above.

## Troubleshooting

- **"Request failed (500)" when signing up or logging in**: the backend is not running. Start `uvicorn app.main:app --port 8000` in `backend`.
- **"Cross-site request blocked"**: see the security notes above (open the app at `http://localhost:5173`).
- **Blank page after pulling new code**: run `npm install` in `frontend` and restart `npm run dev`.
- **Export says "Nothing to export yet"**: the project has no sections; generate a site, use a template or add sections in the editor.

## Known limitations

- Images are links only (https URLs); there is no upload yet, and exports do not include images.
- You cannot add or delete pages in the editor yet; pages come from generation or a template.
- "Save my site as a template" does not exist; the 21 built-in templates are defined in code.
- The sample (mock) generator does not use AI. Its results are labelled "(not AI)" in the app, but the label is not written into exported sites.
- Rate limits live in memory and reset when the backend restarts.
- Hosting files (`Dockerfile`, `render.yaml`, PostgreSQL support) are untested; the single-server mode itself was tested with SQLite.
- The React export was verified to type-check and build; there is no contact form; contact details are shown as links (mailto, tel, WhatsApp).

## Migrations

```bash
cd backend
alembic upgrade head
alembic revision --autogenerate -m "message"
```

## Local AI (Ollama)

WebGenius AI can write website text with a model running on your own computer.
Nothing is sent to any online service and no API key is needed.

### How it works

The AI is asked only for **text** (headline, about paragraph, services, FAQs and suggested
colors). The layout is built by code from a fixed set of sections and checked against a
strict schema, so a weak or confused model cannot break your site. Anything the model
leaves out or gets wrong is replaced with default text, and you are told which.
Testimonials, prices and contact details are never invented: they are clearly marked
placeholders for you to fill in.

### Set it up

1. Install Ollama from https://ollama.com
2. Download the model (about 1 GB): `ollama pull qwen2.5:1.5b`
3. Make sure Ollama is running (`ollama serve`; the desktop app does this for you).
4. In `.env`, keep the defaults (`AI_PROVIDER=mock` is fine; you can pick Ollama in the generator):

```
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:1.5b
OLLAMA_TIMEOUT_SECONDS=120
```

### Check that it really works

From the `backend` folder with the virtualenv active:

```bash
python scripts/check_ollama.py
```

It checks that Ollama is reachable and the model is installed, then generates a sample
site and prints the headline the model wrote. Exit code 0 means success. Then open any
project, click **Generate with AI**, check the **AI status** panel, choose **Ollama
(local AI)** and generate. The result is labelled "Written by local AI". If you see
"Sample content, not AI" instead, the sample generator was used.

### Troubleshooting

| Message | What to do |
| --- | --- |
| Cannot reach Ollama | Start it: `ollama serve`. |
| Model is not installed | Run `ollama pull qwen2.5:1.5b`. |
| The AI took too long | Increase `OLLAMA_TIMEOUT_SECONDS`, or use a shorter description. |
| The model did not return valid JSON | Try again; small models sometimes fail. |

### Security

Ollama has no login. Keep it bound to this computer. The app refuses to start if
`OLLAMA_BASE_URL` points anywhere except `127.0.0.1`/`localhost`, unless you explicitly set
`ALLOW_REMOTE_OLLAMA=true`.

### The sample generator

`AI_PROVIDER=mock` (and the "Sample generator" choice in the UI) returns ready-made text
for each business type. It is for development and testing, it is **not AI**, and the app
always labels its output that way.

### Adding another model later

Implement the `AIProvider` interface in `backend/app/ai/providers/base.py` and register it
in `backend/app/ai/providers/__init__.py`.
