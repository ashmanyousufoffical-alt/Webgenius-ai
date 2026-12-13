// Builds backend/app/export/static/styles.css for exported static sites.
// Run: npm run build:export-css   (after changing backend/app/export/html_site.py or src/index.css)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const marker = "/* ---- Generated website styling";
const css = readFileSync(path.join(root, "src/index.css"), "utf8");
const at = css.indexOf(marker);
if (at < 0) throw new Error("Could not find the generated-website section in src/index.css");

const extra = `
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
.wg-placeholder {
  background-image: linear-gradient(135deg, color-mix(in srgb, var(--wg-primary) 12%, var(--wg-bg)), color-mix(in srgb, var(--wg-primary) 38%, var(--wg-bg)));
}
`;
const tmp = path.join(root, "scripts/.export-input.css");
writeFileSync(tmp, `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n${css.slice(at)}\n${extra}`);
const outDir = path.resolve(root, "../backend/app/export/static");
mkdirSync(outDir, { recursive: true });
try {
  execFileSync(
    path.join(root, "node_modules/.bin/tailwindcss"),
    ["-c", "tailwind.export.config.js", "-i", tmp, "-o", path.join(outDir, "styles.css"), "--minify"],
    { cwd: root, stdio: "inherit" },
  );
} finally {
  rmSync(tmp, { force: true });
}
console.log("wrote backend/app/export/static/styles.css");
