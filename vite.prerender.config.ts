import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

// SSR build of src/prerender/entry.tsx, used by scripts/prerender.mjs after the normal build.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: "@/lib/firebase",
        replacement: path.resolve(import.meta.dirname, "./src/prerender/firebase-stub.ts"),
      },
      { find: "@", replacement: path.resolve(import.meta.dirname, "./src") },
    ],
  },
  css: { modules: undefined },
  build: {
    ssr: "src/prerender/entry.tsx",
    outDir: "node_modules/.prerender",
    emptyOutDir: true,
    copyPublicDir: false,
  },
});
