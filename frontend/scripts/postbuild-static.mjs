// After `vite build --mode static`: make the site work and be findable on GitHub Pages.
//  * dist/404.html          : lets deep links such as /dashboard load the app (Pages has no rewrites)
//  * dist/<route>/index.html: real pages (HTTP 200) for the public routes, each with its own title,
//                             description and canonical link, so search engines can index them
//  * dist/sitemap.xml, dist/robots.txt, dist/.nojekyll
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

function readEnvFile() {
  const out = {};
  const file = path.join(root, ".env.static");
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m && !line.trim().startsWith("#")) out[m[1]] = m[2];
    }
  }
  return { ...out, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith("VITE_"))) };
}

const env = readEnvFile();
const siteUrl = (env.VITE_SITE_URL || "").replace(/\/?$/, "/");
if (!siteUrl || siteUrl === "/") {
  console.error("VITE_SITE_URL is not set (see frontend/.env.static).");
  process.exit(1);
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const index = fs.readFileSync(path.join(dist, "index.html"), "utf8");

fs.writeFileSync(path.join(dist, "404.html"), index);
fs.writeFileSync(path.join(dist, ".nojekyll"), "");

const templates = JSON.parse(fs.readFileSync(path.join(root, "src/static/data/templates.json"), "utf8"));

const routes = [
  { path: "", title: null, description: null, h1: null },
  {
    path: "templates",
    title: "Website templates | WebGenius AI",
    description: `Browse ${templates.length} free website templates (bakery, restaurant, portfolio, agency, shop and more) and customise them in your browser.`,
    h1: "Website templates",
  },
  ...templates.map((t) => ({
    path: `templates/${t.id}`,
    title: `${t.name} website template | WebGenius AI`,
    description: `${t.name}: ${t.description}`.slice(0, 300),
    h1: `${t.name} website template`,
    body: t.description,
  })),
];

const urls = [];
for (const r of routes) {
  const url = siteUrl + (r.path ? r.path + "/" : ""); // GitHub Pages serves folders with a trailing slash
  urls.push(url);
  if (!r.path) continue; // the home page is index.html itself
  let html = index;
  html = html.replace(/<title>.*?<\/title>/s, `<title>${esc(r.title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(r.description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(r.title)}" />`);
  html = html.replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(r.description)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`);
  html = html.replace(/<main style="[^"]*">.*?<\/main>/s, `<main style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem"><h1>${esc(r.h1)}</h1><p>${esc(r.body ?? r.description)}</p><p>This app needs JavaScript. Please enable it to build your website.</p></main>`);
  const dir = path.join(dist, r.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join("\n") +
  "\n</urlset>\n";
fs.writeFileSync(path.join(dist, "sitemap.xml"), sitemap);

// robots.txt only works at the domain root; on a project site (/repo/) it is ignored by crawlers,
// but it is still written so it can be copied if a custom domain is added later.
const basePath = new URL(siteUrl).pathname;
fs.writeFileSync(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: ${basePath}dashboard\nDisallow: ${basePath}projects/\nDisallow: ${basePath}account\n\nSitemap: ${siteUrl}sitemap.xml\n`,
);

console.log(`postbuild: 404.html, ${routes.length - 1} prerendered routes, sitemap with ${urls.length} URLs`);
