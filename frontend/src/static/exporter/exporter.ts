/** Website package builder (HTML or React project), a TypeScript port of backend/app/export/exporter.py. */
import assets from "../data/exportAssets.json";
import reactConfig from "../data/reactConfig.json";
import reactTemplate from "../data/reactTemplate.json";
import { SpecError, parseWebsite, type WebsiteSpec } from "../spec";
import { esc, pageFilenames, renderDocument } from "./htmlSite";
import { makeZip } from "./zip";

export type ExportFormat = "html" | "react";

export class ExportError extends Error {}

export const MAX_ARCHIVE_BYTES = 20 * 1024 * 1024;
export const MAX_FILES = 200;

const RESERVED = new Set(["con", "prn", "aux", "nul", ...Array.from({ length: 9 }, (_, i) => `com${i + 1}`), ...Array.from({ length: 9 }, (_, i) => `lpt${i + 1}`)]);

export function safeArchivePath(name: string): string {
  const bad = () => new ExportError("Unsafe file name in export");
  if (typeof name !== "string" || !name || Array.from(name).length > 200) throw bad();
  if (name.includes("\\") || Array.from(name).some((c) => c.charCodeAt(0) < 32)) throw bad();
  if (name.startsWith("/") || /^[A-Za-z]:/.test(name)) throw bad();
  for (const part of name.split("/")) {
    if (!part || part === "." || part === ".." || part !== part.trim() || part.endsWith(".")) throw bad();
    if (RESERVED.has(part.split(".")[0].toLowerCase())) throw bad();
  }
  return name;
}

export function packageSlug(name: string): string {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/^-+|-+$/g, "");
  return s || "website";
}

export interface PageInfo {
  title: string;
  slug: string;
  file: string;
}
export interface ExportResult {
  format: ExportFormat;
  folder: string;
  files: Record<string, Uint8Array>;
  warnings: string[];
  pages: PageInfo[];
  archiveName: string;
}

const enc = new TextEncoder();
const u8 = (s: string) => enc.encode(s);
const cps = (s: string, n: number) => Array.from(s).slice(0, n).join("");

export async function toZip(result: ExportResult): Promise<Uint8Array> {
  if (Object.keys(result.files).length > MAX_FILES) throw new ExportError("Too many files to export");
  const seen = new Set<string>();
  const entries = Object.keys(result.files)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((rel) => {
      const path = safeArchivePath(`${result.folder}/${safeArchivePath(rel)}`);
      if (seen.has(path.toLowerCase())) throw new ExportError("Duplicate file name in export");
      seen.add(path.toLowerCase());
      return { path, data: result.files[rel] };
    });
  const out = await makeZip(entries);
  if (out.length > MAX_ARCHIVE_BYTES) throw new ExportError("The exported site is too large");
  return out;
}

export interface StoredPage {
  title: string;
  slug: string;
  content: unknown;
}

/** Validate stored data again before exporting it. */
export function buildSpec(theme: unknown, pages: StoredPage[]): WebsiteSpec {
  if (!pages.length) throw new ExportError("This project has no pages yet.");
  let spec: WebsiteSpec;
  try {
    spec = parseWebsite({
      theme: theme ?? {},
      pages: pages.map((p) => ({ title: p.title, slug: p.slug, ...((p.content as object) ?? { sections: [] }) })),
    });
  } catch (e) {
    if (e instanceof SpecError) {
      throw new ExportError(`The saved site has invalid content (${e.message}). Open the editor and fix it first.`);
    }
    throw e;
  }
  if (!spec.pages.some((p) => p.sections.length)) {
    throw new ExportError("Nothing to export yet: add some sections to your pages first.");
  }
  return spec;
}

const oneLine = (text: string, limit = 100) => cps(text.replace(/\s+/g, " ").trim(), limit);
const md = (text: string, limit = 100) => oneLine(text, limit).replace(/[<>`[\]*_|\\]/g, "");
const warningsMd = (w: string[]) => (w.length ? "\n## Things to check\n\n" + w.map((x) => `- ${x}`).join("\n") + "\n" : "");

function htmlReadme(name: string, pages: PageInfo[], warnings: string[]): string {
  const rows = pages.map((p) => `- \`${p.file}\`: ${md(p.title)}`).join("\n");
  return `# ${md(name)}

A static website made with WebGenius AI. It is plain HTML, CSS and a tiny bit of JavaScript:
no build step, no framework, no tracking.

## Open it

Double-click \`index.html\`, or serve the folder with any static file host.
To try it locally: \`python -m http.server 8080\` inside this folder, then visit http://localhost:8080.

## Pages

${rows}

## What is inside

- \`css/styles.css\`: all styling (colours and font are set at the top of each page's \`<body>\` style).
- \`js/script.js\`: the mobile menu button.
- Images that you linked with https addresses are loaded from those addresses; this site does not contain copies of them.

## Editing

Open the \`.html\` files in any text editor. To change colours, edit the \`--wg-primary\`, \`--wg-bg\`
and \`--wg-text\` values in the \`<body style="...">\` of each page.
${warningsMd(warnings)}
Nothing was uploaded or published for you. Put these files on any host you choose when you are ready.
`;
}

function reactReadme(name: string, warnings: string[]): string {
  return `# ${md(name)}

A React + TypeScript + Tailwind project made with WebGenius AI (built with Vite).
The page content lives in \`src/data/site.json\`; the components in \`src/components/site\` draw it.

## Run it

You need Node.js 18 or newer.

\`\`\`bash
npm install
npm run dev      # development server with live reload
npm run build    # production files in dist/
npm run preview  # try the production build locally
\`\`\`

## Edit it

- Text, links, colours and sections: \`src/data/site.json\`.
- Look of each section: \`src/components/site/sections/*.tsx\`.
- Global styles and colour variables: \`src/index.css\`.
- Pages are switched in the browser with \`?page=<slug>\` (for example \`?page=menu\`). If you host the
  built site, any static host works.

Section types are limited to the approved components in \`src/components/site/sections\`; the
JSON file contains data only, never code.
${warningsMd(warnings)}
Nothing was uploaded or published for you.
`;
}

export function exportHtml(name: string, description: string, spec: WebsiteSpec): ExportResult {
  const filenames = pageFilenames(spec.pages);
  const warnings: string[] = [];
  const files: Record<string, Uint8Array> = {};
  const pages: PageInfo[] = [];
  for (const page of spec.pages) {
    const doc = renderDocument(spec, page, { siteName: name, description, filenames, warnings });
    files[filenames[page.slug]] = u8(doc);
    pages.push({ title: page.title, slug: page.slug, file: filenames[page.slug] });
  }
  files["css/styles.css"] = u8(assets.styles_css);
  files["js/script.js"] = u8(assets.script_js);
  files["README.md"] = u8(htmlReadme(name, pages, warnings));
  const folder = `${packageSlug(name)}-website`;
  return { format: "html", folder, files, warnings, pages, archiveName: `${folder}.zip` };
}

function indexHtml(name: string, description: string): string {
  const desc = cps((description || "").trim().replace(/\n/g, " "), 160);
  const meta = desc ? `    <meta name="description" content="${esc(desc)}" />\n` : "";
  return (
    '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n' +
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
    `    <title>${esc(name)}</title>\n${meta}  </head>\n  <body>\n` +
    '    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n'
  );
}

function sectionLinks(section: { content: unknown }): { href: string }[] {
  const c = section.content as Record<string, unknown>;
  const out: { href: string }[] = [];
  if (Array.isArray(c.links)) out.push(...(c.links as { href: string }[]));
  for (const k of ["cta", "cta_primary", "cta_secondary", "button"]) {
    const v = c[k];
    if (v) out.push(v as { href: string });
  }
  return out;
}

export function exportReact(name: string, description: string, spec: WebsiteSpec): ExportResult {
  const files: Record<string, Uint8Array> = {};
  for (const [path, content] of Object.entries(reactTemplate as Record<string, string>)) files[path] = u8(content);
  const site = { name: oneLine(name, 100), theme: spec.theme, pages: spec.pages };
  const pkg = { ...reactConfig.package_json, name: packageSlug(name) };
  files["package.json"] = u8(JSON.stringify(pkg, null, 2) + "\n");
  files["tsconfig.json"] = u8(JSON.stringify(reactConfig.tsconfig, null, 2) + "\n");
  files["vite.config.ts"] = u8(reactConfig.vite_config);
  files["tailwind.config.js"] = u8(reactConfig.tailwind);
  files["postcss.config.js"] = u8(reactConfig.postcss);
  files["index.html"] = u8(indexHtml(name, description));
  files["src/main.tsx"] = u8(reactConfig.main);
  files["src/App.tsx"] = u8(reactConfig.app);
  // src/index-wg.css is the template's generated stylesheet; it becomes src/index.css here.
  const wg = (reactTemplate as Record<string, string>)["src/index-wg.css"] ?? "";
  delete files["src/index-wg.css"];
  files["src/index.css"] = u8("@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\n" + wg);
  files["src/vite-env.d.ts"] = u8('/// <reference types="vite/client" />\n');
  const siteJson = JSON.stringify(site, null, 2) + "\n";
  files["src/data/site.json"] = u8(siteJson);
  files[".gitignore"] = u8("node_modules\ndist\n");
  const warnings: string[] = [];
  if (siteJson.includes('"/assets/')) {
    warnings.push("Some images point to /assets/ files that are not included; add them to the public/ folder or change the links.");
  }
  if (spec.pages.some((p) => p.sections.some((s) => sectionLinks(s).some((l) => l.href.startsWith("/"))))) {
    warnings.push('Links that start with "/" (like "/menu") do nothing in this project; use page links in site.json instead.');
  }
  files["README.md"] = u8(reactReadme(name, warnings));
  const pages = spec.pages.map((p) => ({ title: p.title, slug: p.slug, file: "src/data/site.json" }));
  const folder = `${packageSlug(name)}-react`;
  return { format: "react", folder, files, warnings, pages, archiveName: `${folder}.zip` };
}

export function buildExport(
  fmt: ExportFormat,
  name: string,
  description: string,
  theme: unknown,
  pages: StoredPage[],
): ExportResult {
  const spec = buildSpec(theme, pages);
  if (fmt === "html") return exportHtml(name, description, spec);
  if (fmt === "react") return exportReact(name, description, spec);
  throw new ExportError("Unknown export format");
}
