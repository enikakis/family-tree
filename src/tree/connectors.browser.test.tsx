import type { ReactNode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import { createDisplay } from "../display";
import { createFamily, type FamilyInput } from "../family";
import { el } from "../locales/el";
import { en } from "../locales/en";
import { input, person, type TestPerson, type TestUnion } from "../testing/fixtures";
import { buildTree } from "./build";
import { FamilyTree } from "./FamilyTree";

type Data = FamilyInput<TestPerson, TestUnion>;

/** The test family's tree in Greek, in a wrapper of the given width in px. */
function tree(focus: string, px: number, data: Data = input): ReactNode {
  return (
    // The package sets no font; the host does. Arial and its metric-compatible Liberation Sans (on
    // CI's Linux) give the labels the same widths everywhere, unlike `system-ui`.
    <div style={{ width: `${px}px`, fontFamily: 'Arial, "Liberation Sans", sans-serif' }}>
      <FamilyTree data={data} focus={focus} locale={el} href={(id) => `#/${id}`} />
    </div>
  );
}

/** Renders the tree and waits until the lines are drawn. */
async function drawn(focus: string, px: number, data: Data = input) {
  const screen = render(tree(focus, px, data));
  await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
  const element = screen.container.querySelector<HTMLElement>(".ft-tree") as HTMLElement;
  await expect.poll(() => element.querySelectorAll("svg.ft-links path").length).toBeGreaterThan(0);
  return { screen, element };
}

/** The lines `FamilyTree` collected for the tree on the page: the same input builds the same keys. */
function linksOf(focus: string, element: HTMLElement, data: Data = input) {
  const family = createFamily(data);
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  const style = getComputedStyle(element);
  const inner = element.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  const person = family.byId.get(focus);
  if (!person) throw new Error(`no ${focus}`);
  return buildTree({
    person,
    family,
    show: createDisplay(el),
    locale: el,
    href: (id) => `#/${id}`,
    width: Math.floor(inner / rem / 0.25) * 0.25,
    expanded: new Set(),
    nameLang: undefined,
    renderFocus: undefined,
    nameId: "x",
    transitionName: () => undefined,
  }).links;
}

const keyed = (element: HTMLElement, key: string) => element.querySelector(`[data-k="${key}"]`) as HTMLElement;

/** The first and last points of a path made of `M`, `V`, `H`, `Q`, as `[x, y]`. */
function ends(path: Element): { start: [number, number]; end: [number, number] } {
  const d = path.getAttribute("d") ?? "";
  const start = /^M([\d.-]+) ([\d.-]+)/.exec(d) as RegExpExecArray;
  let x = Number(start[1]);
  let y = Number(start[2]);
  for (const [, cmd, args] of d.matchAll(/([VHQ])([^VHQ]*)/g)) {
    const n = args.trim().split(/[ ,]+/).map(Number);
    if (cmd === "V") y = n[0];
    else if (cmd === "H") x = n[0];
    else {
      x = n[2];
      y = n[3];
    }
  }
  return { start: [Number(start[1]), Number(start[2])], end: [x, y] };
}

const near = (value: number, expected: number) => expect(Math.abs(value - expected)).toBeLessThanOrEqual(2);

describe("the lines", () => {
  it("are one path for each link and one trunk, at 1280px", async () => {
    const { element } = await drawn("nikos", 1280);
    const links = linksOf("nikos", element);
    expect(element.querySelectorAll("svg.ft-links path")).toHaveLength(links.length + 1);
  });

  it("run the trunk from the parents' card to the person's avatar", async () => {
    const { element } = await drawn("nikos", 1280);
    const origin = element.getBoundingClientRect();
    const trunk = element.querySelector("svg.ft-links path.ft-trunk:last-child") as Element;
    const parents = element.querySelector('[data-gen="1"]')?.getBoundingClientRect() as DOMRect;
    const avatar = element.querySelector("[data-focus] [data-k]")?.getBoundingClientRect() as DOMRect;
    const { start, end } = ends(trunk);
    near(start[0], (parents.left + parents.right) / 2 - origin.left);
    near(start[1], parents.bottom - origin.top);
    near(end[1], avatar.top - origin.top);
  });

  it("end each one going down at the top centre of the avatar it leads to", async () => {
    const { element } = await drawn("nikos", 1280);
    const origin = element.getBoundingClientRect();
    const links = linksOf("nikos", element);
    const paths = [...element.querySelectorAll("svg.ft-links path")];
    const downs = links.flatMap((link, i) => (link.type === "down" ? [{ link, path: paths[i] }] : []));
    expect(downs.length).toBeGreaterThan(0);
    for (const { link, path } of downs) {
      if (link.type !== "down") continue;
      const box = keyed(element, link.to).getBoundingClientRect();
      const { end } = ends(path);
      near(end[0], (box.left + box.right) / 2 - origin.left);
      near(end[1], box.top - origin.top);
    }
  });

  it("are dashed to half-siblings", async () => {
    const data: Data = {
      ...input,
      people: [...input.people, person("half", "Ειρήνη", "female", 1960), person("dad", "Πέτρος", "male", 1925)],
      parents: [...(input.parents ?? []), ["giorgis", "half"], ["dad", "half"]],
    };
    // Half-siblings need two recorded parents sharing exactly one: nikos has two, so does "half".
    const { element } = await drawn("nikos", 1280, data);
    const links = linksOf("nikos", element, data);
    const paths = [...element.querySelectorAll("svg.ft-links path")];
    const halves = links.flatMap((link, i) => (link.type === "sibling" && link.half ? [paths[i]] : []));
    expect(halves.length).toBeGreaterThan(0);
    for (const path of halves) expect(path.classList.contains("ft-dash")).toBe(true);
    const whole = links.flatMap((link, i) => (link.type === "sibling" && !link.half ? [paths[i]] : []));
    for (const path of whole) expect(path.classList.contains("ft-dash")).toBe(false);
  });

  it("take the colour of their generation of descendants, ft-g1 to ft-g4", async () => {
    const data: Data = {
      ...input,
      people: [...input.people, person("g3", "Ελπίδα", "female", 2010), person("g4", "Ηλίας", "male", 2035)],
      parents: [...(input.parents ?? []), ["grandson", "g3"], ["g3", "g4"]],
    };
    const { element } = await drawn("manolis", 1280, data);
    const links = linksOf("manolis", element, data);
    const paths = [...element.querySelectorAll("svg.ft-links path")];
    const depthOf = (key: string) => keyed(element, key).closest("[data-depth]")?.getAttribute("data-depth");
    const seen = new Set<string>();
    links.forEach((link, i) => {
      if (link.type !== "child") return;
      const depth = depthOf(link.to);
      expect(depth).toBeDefined();
      expect(paths[i].classList.contains(`ft-g${depth}`)).toBe(true);
      seen.add(`ft-g${depth}`);
    });
    expect([...seen].sort()).toEqual(["ft-g1", "ft-g2", "ft-g3", "ft-g4"]);
  });

  it("are drawn for ids that are not CSS identifiers", async () => {
    const odd = ["I 1", 'a"b', "@I1@", "1st"];
    const data: Data = {
      people: [
        person(odd[0], "Γιώργος", "male", 1900),
        person(odd[1], "Μαρία", "female", 1902),
        person(odd[2], "Νίκος", "male", 1925),
        person(odd[3], "Άννα", "female", 1950),
      ],
      parents: [
        [odd[0], odd[2]],
        [odd[1], odd[2]],
        [odd[2], odd[3]],
      ],
    };
    const { element } = await drawn(odd[2], 1280, data);
    const links = linksOf(odd[2], element, data);
    expect(links.length).toBeGreaterThan(0);
    expect(element.querySelectorAll("svg.ft-links path")).toHaveLength(links.length + 1);
  });

  it("redraw to the new width when the tree is resized", async () => {
    const screen = render(tree("nikos", 1280));
    const element = screen.container.querySelector<HTMLElement>(".ft-tree") as HTMLElement;
    const svg = () => element.querySelector("svg.ft-links") as SVGSVGElement;
    await expect.poll(() => svg().getAttribute("width")).toBe(String(element.clientWidth));
    (screen.container.firstElementChild as HTMLElement).style.width = "768px";
    await expect.poll(() => element.clientWidth).toBeLessThan(800);
    await expect.poll(() => svg().getAttribute("width")).toBe(String(element.clientWidth));
    expect(svg().querySelectorAll("path").length).toBeGreaterThan(0);
  });

  it("are drawn once where there is no ResizeObserver, as in jsdom", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const { element } = await drawn("nikos", 1280);
    expect(element.querySelectorAll("svg.ft-links path")).toHaveLength(linksOf("nikos", element).length + 1);
  });

  it("leave the tree without a sideways scroll at 360px, with long names", async () => {
    const long = {
      ...person("long", "Αλεξανδροπουλοπαπαδοπουλος", "male", 1990),
      surname: "Παπαδοπουλοαλεξανδροπουλοκαραγιαννοπουλος",
    };
    const data: Data = {
      ...input,
      people: [...input.people, long],
      parents: [...(input.parents ?? []), ["anna", "long"]],
    };
    const { element } = await drawn("anna", 360, data);
    expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
  });
});

describe("the generation labels", () => {
  const labels = (element: HTMLElement) =>
    [...element.querySelectorAll(".ft-labels > div")].map((row) => row.textContent);

  it("name the generations in the gutter at 1280px", async () => {
    const { element } = await drawn("nikos", 1280);
    await expect.poll(() => labels(element)).toEqual(expect.arrayContaining(["Γονείς", "Παππούδες", "Προπαππούδες"]));
  });

  it.each([
    ["el", el],
    ["en", en],
  ])("keep their full form and clear of the tree's edge at 1280px (%s)", async (_, locale) => {
    for (const focus of ["nikos", "giorgis"]) {
      const screen = render(
        <div style={{ width: "1280px", fontFamily: 'Arial, "Liberation Sans", sans-serif' }}>
          <FamilyTree data={input} focus={focus} locale={locale} href={(id) => `#/${id}`} />
        </div>,
      );
      const element = screen.container.querySelector<HTMLElement>(".ft-tree") as HTMLElement;
      await expect.poll(() => element.querySelectorAll(".ft-labels span").length).toBeGreaterThan(0);
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const edge = element.getBoundingClientRect().left;
      for (const row of element.querySelectorAll<HTMLElement>(".ft-labels > div")) {
        const span = row.querySelector("span") as HTMLElement;
        const n = Number(row.dataset.depth ?? 0);
        const full = row.dataset.depth
          ? locale.generationDown(n)
          : [1, 2, 3, 4, 5].map((g) => locale.generationUp(g)).find((t) => t === span.textContent);
        expect(span.textContent).toBe(full);
        expect(span.getBoundingClientRect().left).toBeGreaterThanOrEqual(edge + 0.5 * rem - 0.5);
      }
      screen.unmount();
    }
  });

  it("are the long form, the short form or empty at 360px, and fit their row", async () => {
    const { element } = await drawn("nikos", 360);
    const rows = [...element.querySelectorAll<HTMLElement>(".ft-labels > div")];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const span = row.querySelector("span") as HTMLElement;
      const gen = row.dataset.depth ? Number(row.dataset.depth) : null;
      const text = span.textContent ?? "";
      if (gen === null) {
        const forms = [1, 2, 3, 4, 5].flatMap((n) => [el.generationUp(n), el.generationUpShort(n), ""]);
        expect(forms).toContain(text);
      }
      if (text === "") continue;
      const outer = row.getBoundingClientRect();
      const inner = span.getBoundingClientRect();
      expect(inner.left).toBeGreaterThanOrEqual(outer.left - 0.5);
      expect(inner.right).toBeLessThanOrEqual(outer.right + 0.5);
      expect(inner.top).toBeGreaterThanOrEqual(outer.top - 0.5);
      expect(inner.bottom).toBeLessThanOrEqual(outer.bottom + 0.5);
    }
  });

  it("sit on the tree's background, with room above and below, over the rule at 360px", async () => {
    const { element } = await drawn("nikos", 360);
    const root = element.closest(".ft-root") as HTMLElement;
    const probe = document.createElement("div");
    probe.style.backgroundColor = getComputedStyle(root).getPropertyValue("--ft-bg");
    root.append(probe);
    const bg = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const spans = [...element.querySelectorAll<HTMLElement>(".ft-labels span")];
    expect(spans.length).toBeGreaterThan(0);
    for (const span of spans) {
      const style = getComputedStyle(span);
      expect(style.backgroundColor).toBe(bg);
      expect(bg).not.toBe("rgba(0, 0, 0, 0)");
      expect(style.paddingTop).toBe("6px");
      expect(style.paddingBottom).toBe("6px");
    }
  });
});
