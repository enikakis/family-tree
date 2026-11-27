import { page, userEvent } from "@vitest/browser/context";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import { el } from "../locales/el";
import { input } from "../testing/fixtures";
import { FamilyTree } from "./FamilyTree";

const widths = [360, 768, 1280];
const themes = ["light", "dark"] as const;
const people = ["nikos", "giorgis", "yiannis"];
const cases = widths.flatMap((px) => themes.flatMap((theme) => people.map((focus) => [px, theme, focus] as const)));

/** What axe finds wrong in an element, rule by rule, with the elements and why. */
async function violations(element: HTMLElement) {
  const results = await axe.run(element);
  return results.violations.map((violation) => ({
    rule: violation.id,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")}: ${node.failureSummary}`),
  }));
}

describe("accessibility", () => {
  it.each(themes)("a hovered person's initials keep their contrast, %s", async (theme) => {
    await page.viewport(768, 1600);
    const screen = render(
      <div style={{ width: "768px", fontFamily: 'Arial, "Liberation Sans", sans-serif' }}>
        <FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} theme={theme} />
      </div>,
    );
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const root = screen.container.querySelector<HTMLElement>(".ft-root")!;
    // A link whose avatar shows initials: hovering colours them with the accent.
    const link = [...root.querySelectorAll<HTMLAnchorElement>("a")].find((a) =>
      a.querySelector(".ft-avatar:not(:has(img))"),
    )!;
    await userEvent.hover(link);
    expect(link.matches(":hover")).toBe(true);
    expect(await violations(link)).toEqual([]);
    await userEvent.unhover(link);
  });

  it.each(cases)("axe finds no violations at %ipx, %s, around %s", async (px, theme, focus) => {
    // The whole tree in the window, so axe can see every colour it checks.
    await page.viewport(px, 1600);
    const screen = render(
      // Arial and its metric-compatible Liberation Sans (on CI's Linux) wrap the names the same everywhere.
      <div style={{ width: `${px}px`, fontFamily: 'Arial, "Liberation Sans", sans-serif' }}>
        <FamilyTree data={input} focus={focus} locale={el} href={(id) => `#/${id}`} theme={theme} />
      </div>,
    );
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const root = screen.container.querySelector<HTMLElement>(".ft-root")!;
    const lines = root.querySelector<SVGSVGElement>("svg.ft-links")!;
    await expect.poll(() => lines.querySelectorAll("path").length).toBeGreaterThan(0);
    // axe leaves the contrast of anything outside the window unchecked: the whole tree must be in it.
    expect(root.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    expect(await violations(root)).toEqual([]);
    // axe cannot see through an SVG, so it leaves the contrast of the text over the lines' layer
    // unchecked. That layer is transparent but for the lines: without it, the text must pass too.
    lines.style.display = "none";
    expect(await violations(root)).toEqual([]);
  });
});
