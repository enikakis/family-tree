import { defineConfig } from "tsup";

export default defineConfig({
  entry: { layout: "src/layout.ts" },
  format: ["esm", "cjs"],
  dts: true,
  target: "es2022",
  platform: "neutral",
  splitting: true,
  treeshake: true,
  sourcemap: false,
  minify: false,
  clean: true,
  outDir: "dist",
});
