# Online edition on GitHub Pages (free, no server)

The online edition runs **entirely in the visitor's browser**. There is no backend, no login and no AI:

- Every visitor makes their own websites; they are saved in *their* browser (IndexedDB) and never uploaded.
- The generator is the clearly labelled **sample generator (not AI)**. Real AI needs Ollama on your own computer.
- Visitors should download a **backup** (Your data page) because clearing browser data deletes projects.

Nothing is published until **you** push to GitHub and switch Pages on.

## 1. Make the repository public
GitHub Pages is free only for public repositories. Check that no secrets are in the repo first
(`.env` is git-ignored; only `.env.example` is uploaded).
GitHub -> your repo -> **Settings** -> **General** -> bottom **Danger Zone** -> **Change visibility** -> Public.

## 2. Check the two address settings
Open `frontend/.env.static`. The defaults match `github.com/ashmanyousufoffical-alt/webgenius-ai`:

```
VITE_BASE=/webgenius-ai/
VITE_SITE_URL=https://ashmanyousufoffical-alt.github.io/webgenius-ai/
```
If your GitHub name or repository name is different, change both. (The workflow also derives them
from the repository, so for the automatic deploy they are filled in for you.)

## 3. Upload the new files and turn Pages on
1. Upload/push the project (the new `.github/workflows/pages.yml` must be included; it is a hidden folder).
2. Repo -> **Settings** -> **Pages** -> **Build and deployment** -> Source: **GitHub Actions**.
3. Repo -> **Actions** tab -> "Deploy online edition to GitHub Pages" runs (about 2 minutes). Green tick = live.
4. Your site: `https://ashmanyousufoffical-alt.github.io/webgenius-ai/`

If the run is red, open it and read the failing step. This workflow could not be run in the environment where it
was written, so the first run is its first real test.

## 4. Get found on Google (Search Console)
Pages gives no ranking guarantee; Google needs days to weeks to index a new site.
1. Open https://search.google.com/search-console and sign in.
2. **Add property** -> **URL prefix** -> paste `https://ashmanyousufoffical-alt.github.io/webgenius-ai/`.
3. Choose the **HTML tag** method. Google shows `<meta name="google-site-verification" content="XXXX" />`.
   Put only the `XXXX` part in `frontend/.env.static` as `VITE_GOOGLE_SITE_VERIFICATION=XXXX`, push, wait for the
   deploy to go green, then click **Verify** in Search Console.
4. Left menu **Sitemaps** -> enter `sitemap.xml` -> **Submit**.
5. **URL inspection** -> paste the site address -> **Request indexing**.

What the build does for search: a title, description, canonical link and social-preview tags; a crawlable fallback
text; real HTML pages (HTTP 200) for the home page, `/templates/` and each of the 21 template pages; `sitemap.xml`.
The signed-in app pages (dashboard, editor) are not meant to be indexed.
`robots.txt` is generated too, but crawlers only read it at the root of a domain, so on a `github.io/repo/` address
it is ignored (a custom domain would fix that).

## Build it yourself
```bash
cd frontend
npm ci
npm run build:static      # output in frontend/dist
npm run preview:static    # try it at http://localhost:4173/webgenius-ai/
```

## Limits to know
- No accounts: data is per browser and per device. Use **Your data -> Download backup / Restore**.
- Only the sample generator; "improve section" can only shorten text.
- The in-browser API implements the same rules as the server (link/image/colour validation, limits), and its export
  output is byte-for-byte identical to the Python exporter for all 21 templates (checked once during development with a comparison script; that script is not part of the repo).
- Not tested here: the GitHub Actions run itself, and how long Google takes to index.
