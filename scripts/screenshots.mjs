// Takes the README's screenshots of the demo, light and dark, into docs/images/.
// Run `npm run demo:build` first; `npm run screenshots` does not build.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const port = 4318;
const url = `http://localhost:${port}/family-tree/#person=I14&compare=I37&lang=en`;
const outDir = fileURLToPath(new URL("../docs/images/", import.meta.url));

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("The preview server did not answer in 10 seconds.");
}

mkdirSync(outDir, { recursive: true });

const server = spawn(
  "npx",
  ["vite", "preview", "--config", "demo/vite.config.ts", "--port", String(port), "--strictPort"],
  { stdio: "ignore" },
);
let browser;
try {
  await waitForServer();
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
  server.kill();
}
