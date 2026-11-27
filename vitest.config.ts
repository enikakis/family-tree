import { configDefaults, defineConfig } from "vitest/config";
import { aliases } from "./demo/aliases";

/*
 * Two projects: `unit` runs in Node (the layout, the texts, rendering on the server, the demo's
 * logic); `browser` runs the component and the demo page in Chromium through Playwright, where they
 * can measure and lay out.
 */
export default defineConfig({
  test: {
    projects: [
      {
        // The README's examples import the package by its name: from the source, not a stale dist/.
        resolve: { alias: aliases },
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}", "demo/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "src/**/*.browser.test.tsx"],
        },
      },
      {
        // The demo imports the package by its name, as its Vite config resolves it.
        resolve: { alias: aliases },
        // Bundled before the first test: found mid-run, they would reload the page and load React twice.
        optimizeDeps: {
          include: [
            "react",
            "react/jsx-dev-runtime",
            "react-dom",
            "react-dom/client",
            "vitest-browser-react",
            "axe-core",
            "@enikakis99/kinship",
            "@enikakis99/kinship/gedcom",
            "@enikakis99/kinship/locales/el",
            "@enikakis99/kinship/locales/en",
          ],
        },
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.tsx", "demo/**/*.browser.test.tsx"],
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
