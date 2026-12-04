import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

function seoFilesPlugin(siteUrl: string): Plugin {
  const origin = siteUrl.replace(/\/$/, "");

  return {
    name: "seo-files",
    closeBundle() {
      const outDir = resolve("dist");
      writeFileSync(
        resolve(outDir, "robots.txt"),
        `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
      );
      writeFileSync(
        resolve(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          `  <url>\n` +
          `    <loc>${origin}/</loc>\n` +
          `    <changefreq>weekly</changefreq>\n` +
          `    <priority>1.0</priority>\n` +
          `  </url>\n` +
          `</urlset>\n`,
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const siteUrl = env.VITE_SITE_URL || "http://localhost:4173";
  // index.html reads %VITE_SITE_URL%; without a default the literal leaks into the build.
  process.env.VITE_SITE_URL = siteUrl;

  return {
    // GitHub Pages serves under /<repo>/, so the base follows the site URL's path.
    base: new URL(siteUrl).pathname.replace(/\/?$/, "/"),
    plugins: [react(), seoFilesPlugin(siteUrl)],
    // three.js alone is ~530 kB; it is already split into its own lazy chunk.
    build: { chunkSizeWarningLimit: 600 },
  };
});
