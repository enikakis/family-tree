import { afterEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import { el } from "../locales/el";
import { input, type TestPerson, type TestUnion } from "../testing/fixtures";
import { FamilyTree, type FamilyTreeProps } from "./FamilyTree";

/** The test family's tree in Greek, with any of its props replaced; returns its root element. */
async function rootOf(props: Partial<FamilyTreeProps<TestPerson, TestUnion>> = {}): Promise<HTMLElement> {
  const screen = render(<FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} {...props} />);
  await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
  return screen.container.querySelector<HTMLElement>(".ft-root")!;
}

/** A colour as the browser computes it ("rgb(…)"), to compare with computed styles. */
function computed(color: string): string {
  const probe = document.createElement("div");
  probe.style.color = color;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** An app's own stylesheet, removed after each test. */
let appStyle: HTMLStyleElement | undefined;
afterEach(() => {
  appStyle?.remove();
  appStyle = undefined;
});
function addAppStyle(css: string): void {
  appStyle = document.createElement("style");
  appStyle.textContent = css;
  document.head.append(appStyle);
}

describe("theme", () => {
  it("is dark with theme='dark', and the root carries the language of the texts", async () => {
    const root = await rootOf({ theme: "dark" });
    expect(getComputedStyle(root).backgroundColor).toBe(computed("hsl(220 18% 9%)"));
    expect(root.getAttribute("lang")).toBe("el");
  });

  it("keeps the look of its links under the app's own link styles", async () => {
    // What CSS frameworks and site themes often set on every link.
    addAppStyle("a { color: rgb(0, 0, 255); text-decoration: underline; }");
    const root = await rootOf({ focus: "giorgis" });
    const links = [...root.querySelectorAll<HTMLElement>("a[data-person]")];
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) {
      const style = getComputedStyle(link);
      expect(style.textDecorationLine, link.dataset.person).toBe("none");
      expect(style.color, link.dataset.person).not.toBe("rgb(0, 0, 255)");
    }
    // The cards are in the tree's own text colour.
    for (const card of root.querySelectorAll(".ft-parent, .ft-chip")) {
      expect(getComputedStyle(card).color).toBe(getComputedStyle(root).color);
    }
  });

  it.each(["light", "dark"] as const)(
    "takes the app's colours, set on the root through className, in %s",
    async (theme) => {
      addAppStyle(".app-tree { --ft-accent: rgb(1, 2, 3); }");
      const root = await rootOf({ theme, className: "app-tree" });
      expect(getComputedStyle(root).getPropertyValue("--ft-accent").trim()).toBe("rgb(1, 2, 3)");
      const avatar = root.querySelector(".ft-focus-avatar")!;
      expect(getComputedStyle(avatar).borderTopColor).toBe("rgb(1, 2, 3)");
    },
  );
});
