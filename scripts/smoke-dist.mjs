// Smoke test of the built package, loaded by its own name so the exports map is exercised.
// Run `npm run build` first; `npm run test:dist` does not build.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const require = createRequire(import.meta.url);

const input = {
  people: [
    { id: "gp", sex: "male" },
    { id: "dad", sex: "male" },
    { id: "mum", sex: "female" },
    { id: "child", sex: "male" },
  ],
  parents: [
    ["gp", "dad"],
    ["dad", "child"],
    ["mum", "child"],
  ],
  unions: [],
};

function check(label, layout) {
  const family = layout.createFamily(input);
  assert.equal(layout.pickAncestors(family, "child", 40).top, 2, `${label}: pickAncestors`);
  const groups = layout.unionGroups(family, "dad");
  assert.ok(
    groups.some((group) => group.children.some((child) => child.id === "child")),
    `${label}: unionGroups`,
  );
  assert.equal(typeof layout.descendantsFitAsTree, "function", `${label}: descendantsFitAsTree`);
}

check("esm", await import("@enikakis99/family-tree/layout"));
check("cjs", require("@enikakis99/family-tree/layout"));

function checkComponent(label, pkg, locale) {
  const html = renderToString(
    createElement(pkg.FamilyTree, { data: input, focus: "child", href: (id) => `#/${id}`, locale }),
  );
  assert.ok(html.includes('role="region"'), `${label}: FamilyTree renders its region`);
  assert.equal(typeof pkg.FamilyTree, "function", `${label}: FamilyTree`);
}

const en = await import("@enikakis99/family-tree/locales/en");
const el = await import("@enikakis99/family-tree/locales/el");
assert.equal(el.el.lang, "el", "esm: el locale");
assert.equal(en.en.lang, "en", "esm: en locale");
assert.equal(require("@enikakis99/family-tree/locales/el").el.lang, "el", "cjs: el locale");
assert.equal(require("@enikakis99/family-tree/locales/en").en.lang, "en", "cjs: en locale");

checkComponent("esm", await import("@enikakis99/family-tree"), el.el);
checkComponent("cjs", require("@enikakis99/family-tree"), en.en);

const css = fileURLToPath(import.meta.resolve("@enikakis99/family-tree/style.css"));
assert.ok(existsSync(css), "style.css resolves to an existing file");

const dist = (file) => readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
for (const file of ["index.js", "index.cjs"]) {
  assert.ok(dist(file).startsWith('"use client";'), `${file} starts with "use client"`);
}
assert.ok(!dist("layout.js").startsWith('"use client"'), 'layout.js has no "use client"');

console.log("dist smoke test passed");
