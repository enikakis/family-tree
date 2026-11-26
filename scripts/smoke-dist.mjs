// Smoke test of the built package, loaded by its own name so the exports map is exercised.
// Run `npm run build` first; `npm run test:dist` does not build.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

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

console.log("dist smoke test passed");
