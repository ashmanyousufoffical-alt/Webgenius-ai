# Putting WebGenius AI online (optional)

Read this first: **uploading the code to GitHub does not make the website available to anyone.** A website only
works while a server runs it. This guide uses one container that serves both the API and the website.

## What works online, and what does not

- Works: sign-up/login, projects, templates, the editor, preview, ZIP export.
- **Sample generator only.** Ollama runs on your own computer and must not be exposed, so an online copy uses the
  sample (mock) generator. The app labels its results "(not AI)".
- Needs a real database. The default SQLite file is erased when a free host restarts, so use PostgreSQL
  (`DATABASE_URL`). **Postgres support was written but not tested by the author**: check the list below after the
  first deploy.

## Settings (environment variables)

| Name | Value |
|------|-------|
| `APP_ENV` | `production` (turns on HTTPS-only cookies, hides API docs, refuses the placeholder secret) |
| `SECRET_KEY` | a long random value: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `DATABASE_URL` | the Postgres address from your host (`postgres://...` is accepted) |
| `AI_PROVIDER` | `mock` |
| `ALLOW_REGISTRATION` | `false` closes sign-ups (existing users can still log in) |
| `SERVE_FRONTEND` | `true` (already set in the Dockerfile) |

`CORS_ORIGINS` is not needed when the website and the API share an address, as they do here.

## Render (free, no card needed for the free services)

Limits of the free plan (Render docs, https://render.com/docs/free): the service sleeps after 15 minutes without
visitors and takes about a minute to wake; 750 instance hours and 5 GB bandwidth per month; the free Postgres is
1 GB and is **deleted after 30 days**. Render itself says the free tier is not meant for production.

1. Put the project on GitHub (private is fine).
2. On render.com, sign up with GitHub. Choose **New, Blueprint**, pick the repository. Render reads `render.yaml`.
3. Wait for the build. Open the address Render shows (`https://webgenius-ai-xxxx.onrender.com`).

## After the first deploy, check

1. `/api/health` answers `{"status": "ok"}`.
2. You can sign up, log in and the session survives a page reload.
3. Create a project from a template, edit it, save, reload: the change is still there.
4. Export a ZIP.
5. Wait for the service to sleep and wake, then log in again: your account is still there (this proves the data
   is in Postgres, not a temporary file).

## Before telling the public

- Sign-ups are open to anyone and there is no email verification. Use `ALLOW_REGISTRATION=false` if you only want
  invited people, or keep an eye on the database size (1 GB on the free plan).
- You will store people's email addresses and their website content. Say so and tell them how to ask for deletion
  (the Account page can delete an account and its projects).
- Rate limits are kept in memory and reset on restart.
