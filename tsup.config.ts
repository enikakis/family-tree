import { copyFile, readFile, writeFile } from "node:fs/promises";
import { defineConfig, type Options } from "tsup";

const shared: Options = {
  format: ["esm", "cjs"],
  dts: true,
  target: "es2022",
  splitting: true,
  treeshake: true,
  sourcemap: false,
  minify: false,
  outDir: "dist",
};

export default defineConfig([
  {
    ...shared,
    // The React-free entries. `dist` is cleaned by the build script: two parallel configs cannot clean safely.
    entry: { layout: "src/layout.ts", "locales/el": "src/locales/el.ts", "locales/en": "src/locales/en.ts" },
    platform: "neutral",
    clean: false,
  },
  {
    ...shared,
    // The component. React and react-dom are peers, so tsup leaves them as imports.
    entry: { index: "src/index.ts" },
    platform: "neutral",
    clean: false,
    // Rollup (tree shaking) drops module-level directives, so the banner stays only with it off.
    treeshake: false,
    banner: { js: '"use client";' },
    esbuildOptions(options) {
      options.jsx = "automatic";
    },
    onSuccess: async () => {
      // tsup's CommonJS output drops the banner, so the directive is put first here.
      const cjs = await readFile("dist/index.cjs", "utf8");
      if (!cjs.startsWith('"use client";')) await writeFile("dist/index.cjs", `"use client";\n${cjs}`);
      // The styles are plain CSS, copied as they are.
      await copyFile("src/style.css", "dist/style.css");
    },
  },
]);
