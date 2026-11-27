import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { aliases } from "./aliases";

// The demo page, served from demo/ and built to demo/dist for GitHub Pages under /family-tree/.
// No React plugin: esbuild compiles the TSX, with the automatic runtime that tsconfig's `jsx` asks for.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "/family-tree/",
  resolve: { alias: aliases },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
