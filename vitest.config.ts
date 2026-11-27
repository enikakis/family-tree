import { configDefaults, defineConfig } from "vitest/config";

/*
 * Two projects: `unit` runs in Node (the layout, the texts, rendering on the server); `browser`
 * runs the component in Chromium through Playwright, where it can measure and lay out.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}", "demo/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "src/**/*.browser.test.tsx"],
        },
      },
      {
        // Bundled before the first test: found mid-run, they would reload the page and load React twice.
        optimizeDeps: {
          include: [
            "react",
            "react/jsx-dev-runtime",
            "react-dom",
            "react-dom/client",
            "vitest-browser-react",
            "axe-core",
          ],
        },
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.tsx"],
          browser: {
            enabled: true,
            provider: "playwright",
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
