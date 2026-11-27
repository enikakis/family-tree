import { fileURLToPath } from "node:url";
import type { Alias } from "vite";

const src = (file: string) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

/**
 * The package by its name, served from the source in ../src: the demo imports it as any app
 * would. Shared by the demo's Vite config and the browser tests.
 */
export const aliases: Alias[] = [
  { find: /^@enikakis99\/family-tree$/, replacement: src("index.ts") },
  { find: /^@enikakis99\/family-tree\/locales\/(el|en)$/, replacement: src("locales/$1.ts") },
  { find: /^@enikakis99\/family-tree\/style\.css$/, replacement: src("style.css") },
];
