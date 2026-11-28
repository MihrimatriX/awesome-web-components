import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { componentStyles } from "./src/components/core/styles";

const OUT_DIR = "lib";

// Optional static stylesheet for SSR pages that want the CSS in the first paint.
// Components still inject the same rules at runtime, so importing it is never required.
function cssFilePlugin(): Plugin {
  return {
    name: "mxac-styles-css",
    closeBundle() {
      writeFileSync(resolve(OUT_DIR, "styles.css"), componentStyles.trimStart());
    },
  };
}

export default defineConfig({
  plugins: [react(), cssFilePlugin()],
  publicDir: false,
  build: {
    outDir: OUT_DIR,
    emptyOutDir: true,
    sourcemap: true,
    minify: false,
    lib: {
      entry: resolve("src/components/index.ts"),
      formats: ["es", "cjs"],
      fileName: (format, entryName) => `${entryName}.${format === "es" ? "js" : "cjs"}`,
    },
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^three($|\/)/],
      output: {
        // One file per module keeps tree-shaking exact (Campfire alone never pulls in
        // three) and keeps each module's "use client" directive in place.
        preserveModules: true,
        preserveModulesRoot: "src/components",
      },
    },
  },
});
