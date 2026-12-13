import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";

const DESCRIPTION =
  "WebGenius AI is a free website builder that runs in your browser: describe your business, pick a template, edit visually, preview on desktop, tablet and mobile, and download clean HTML or React code.";

/** Adds search-engine and social-preview tags to the online edition's index.html. */
function staticSeo(siteUrl: string, googleVerification: string): Plugin {
  return {
    name: "webgenius-static-seo",
    transformIndexHtml(html) {
      const tags = [
        ...(googleVerification ? [`<meta name="google-site-verification" content="${googleVerification.replace(/[^\w-]/g, "")}" />`] : []),
        `<meta name="description" content="${DESCRIPTION}" />`,
        `<link rel="canonical" href="${siteUrl}" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="WebGenius AI" />`,
        `<meta property="og:title" content="WebGenius AI: free website builder in your browser" />`,
        `<meta property="og:description" content="${DESCRIPTION}" />`,
        `<meta property="og:url" content="${siteUrl}" />`,
        `<meta name="twitter:card" content="summary" />`,
        `<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "WebGenius AI",
          url: siteUrl,
          applicationCategory: "DesignApplication",
          operatingSystem: "Any (web browser)",
          description: DESCRIPTION,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        })}</script>`,
      ].join("\n    ");
      const fallback =
        `<div id="root"><main style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem">` +
        `<h1>WebGenius AI: free website builder</h1><p>${DESCRIPTION}</p>` +
        `<p>This app needs JavaScript. Please enable it to build your website.</p></main></div>`;
      return html.replace("</head>", `    ${tags}\n  </head>`).replace('<div id="root"></div>', fallback);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // `--mode static` is enough on its own (the hidden .env.static file may be missing after a web upload).
  const isStatic = mode === "static" || env.VITE_STATIC === "true";
  const siteUrl = (env.VITE_SITE_URL || "").replace(/\/?$/, "/");
  return {
    base: isStatic ? env.VITE_BASE || "/" : "/",
    plugins: [react(), ...(isStatic && env.VITE_SITE_URL ? [staticSeo(siteUrl, env.VITE_GOOGLE_SITE_VERIFICATION || "")] : [])],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      port: 5173,
      // Proxy API calls so the browser stays same-origin in development.
      proxy: {
        "/api": "http://127.0.0.1:8000",
      },
    },
  };
});
