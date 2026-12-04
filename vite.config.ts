import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  fmt: {},
  // Before each commit (.vite-hooks/pre-commit): format, lint and type-check the staged files.
  staged: {
    "*": "vp check --fix",
  },
  lint: {
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  // The Firebase browser key only allows http://localhost:5173, so never drift to another port.
  server: { port: 5173, strictPort: true },
  plugins: lazyPlugins(() => [react(), tailwindcss()]),
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
  // `vp pack` builds only the Cloud Functions (functions/lib), bundling the shared scorer from
  // src/lib/taste. Firebase packages stay external: Cloud Functions installs them from
  // functions/package.json.
  pack: {
    entry: ["functions/src/index.ts"],
    outDir: "functions/lib",
    platform: "node",
    target: "node22",
    format: "esm",
    clean: true,
    deps: { neverBundle: [/^firebase-admin(\/.*)?$/, /^firebase-functions(\/.*)?$/] },
  },
});
