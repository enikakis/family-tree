// Takes the README's screenshots of the demo, light and dark, into docs/images/.
// Run `npm run demo:build` first; `npm run screenshots` does not build.
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

const port = 4318;
const url = `http://127.0.0.1:${port}/family-tree/#person=I14&compare=I37&lang=en`;
const outDir = fileURLToPath(new URL("../docs/images/", import.meta.url));

if (!existsSync(fileURLToPath(new URL("../demo/dist/index.html", import.meta.url)))) {
  console.error("demo/dist is missing. Run `npm run demo:build` first.");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

let server;
let browser;
try {
  server = await preview({
    configFile: fileURLToPath(new URL("../demo/vite.config.ts", import.meta.url)),
    preview: { host: "127.0.0.1", port, strictPort: true },
  });
  browser = await chromium.launch();
  for (const colorScheme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: 1100, height: 1400 },
      colorScheme,
    });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector("svg.ft-links path", { state: "attached" });
    await page.evaluate(() => document.fonts.ready);
    // The header and the tree, down to the end of the tree's region.
    const bottom = await page.evaluate(() => {
      const tree = document.querySelector(".ft-tree") ?? document.querySelector("svg.ft-links")?.parentElement;
      return Math.ceil((tree?.getBoundingClientRect().bottom ?? 0) + window.scrollY);
    });
    const path = `${outDir}demo-${colorScheme}.png`;
    await page.screenshot({
      path,
      fullPage: true,
      clip: { x: 0, y: 0, width: 1100, height: bottom },
    });
    console.log(`${path} (height ${bottom})`);
    await context.close();
  }
} finally {
  await browser?.close();
  await server?.close();
}
