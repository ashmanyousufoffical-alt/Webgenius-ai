// Generates backend/app/export/icons.py from lucide-react so exported static sites
// use exactly the same icons as the editor preview. Run: npm run build:export-icons
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import * as L from "lucide-react";

const names = {
  award: "Award", clock: "Clock", heart: "Heart", image: "Image", leaf: "Leaf", shield: "Shield",
  sparkles: "Sparkles", star: "Star", truck: "Truck", users: "Users", zap: "Zap", check: "Check",
  menu: "Menu", x: "X", chevron_down: "ChevronDown", mail: "Mail", map_pin: "MapPin",
  message_circle: "MessageCircle", phone: "Phone",
};
let out = '"""Inline SVG icons (generated from lucide-react by frontend/scripts/build-export-icons.mjs). Do not edit."""\n\nICONS: dict[str, str] = {\n';
for (const [key, comp] of Object.entries(names)) {
  const svg = renderToStaticMarkup(createElement(L[comp], { className: "__C__", "aria-hidden": "true" }));
  out += `    ${JSON.stringify(key)}: ${JSON.stringify(svg)},\n`;
}
out += "}\n";
writeFileSync(new URL("../../backend/app/export/icons.py", import.meta.url), out);
console.log("wrote icons.py");
