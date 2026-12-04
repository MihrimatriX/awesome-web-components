import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: "lib",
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
