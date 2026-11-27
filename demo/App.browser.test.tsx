import { page, userEvent } from "@vitest/browser/context";
import axe from "axe-core";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-react";
import "@enikakis99/family-tree/style.css";
import "./style.css";
import { App } from "./App";

type Screen = ReturnType<typeof render>;

/** Arial and its metric-compatible Liberation Sans (on CI's Linux) wrap the text the same everywhere. */
const SANS = 'Arial, "Liberation Sans", sans-serif';
const MONO = '"Courier New", "Liberation Mono", monospace';

/** The page as main.tsx renders it, opened at an address hash ("" for none). */
function open(hash = ""): Screen {
  history.replaceState(null, "", location.pathname + location.search + hash);
  const container = document.createElement("div");
  // The page's font stacks (style.css), replaced by fonts that measure the same on every system.
  container.style.fontFamily = SANS;
  container.style.setProperty("--sans", SANS);
  container.style.setProperty("--serif", SANS);
  container.style.setProperty("--mono", MONO);
  document.body.append(container);
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
    { container },
  );
}

/** The heading with the name of the person in the middle. */
const heading = (screen: Screen, name: string) => screen.getByRole("heading", { level: 2, name });

/** Waits until the tree shows this person, with its lines drawn. */
async function drawn(screen: Screen, name: string): Promise<void> {
  await expect.element(heading(screen, name)).toBeVisible();
  await expect.poll(() => screen.container.querySelectorAll("svg.ft-links path").length).toBeGreaterThan(0);
}

/** The generation captions beside the tree («Γονείς», "Parents"…). */
const captions = (screen: Screen) =>
  [...screen.container.querySelectorAll(".ft-labels > div")].map((row) => row.textContent);

/** What axe finds wrong in the page, rule by rule, with the elements and why. */
async function violations() {
  const results = await axe.run(document);
  return results.violations.map((violation) => ({
    rule: violation.id,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")}: ${node.failureSummary}`),
  }));
}

beforeEach(async () => {
  // The tests share one page and its history.
  history.replaceState(null, "", location.pathname + location.search);
  localStorage.clear();
  await page.viewport(1280, 900);
});

afterEach(() => {
  cleanup();
});

describe("the tree", () => {
  it("opens the sample on Δήμος", async () => {
    const screen = open("#lang=el");
    await drawn(screen, "Δήμος Καρύδας");
    await expect.poll(() => captions(screen)).toContain("Γονείς");
    const region = screen.getByRole("region", { name: "Η οικογένεια: Δήμος Καρύδας" }).element();
    expect(region.contains(heading(screen, "Δήμος Καρύδας").element())).toBe(true);
  });

  it("an unknown person in the hash opens the start person and corrects the hash", async () => {
    const screen = open("#person=I999&lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("clicking a parent moves there and back returns", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await userEvent.click(screen.getByRole("link", { name: /^Βασίλης Καρύδας/ }));
    await expect.element(heading(screen, "Βασίλης Καρύδας")).toBeVisible();
    expect(location.hash).toBe("#person=I5&compare=I37&lang=en");
    history.back();
    await expect.element(heading(screen, "Δήμος Καρύδας")).toBeVisible();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("every person's link keeps compare and language", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    const link = screen.container.querySelector<HTMLAnchorElement>('a[data-person="I5"]')!;
    expect(link.href.endsWith("#person=I5&compare=I37&lang=en")).toBe(true);
  });

  it("the facts show birth and death with places", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    const facts = screen.container.querySelector("[data-focus] dl.ft-facts")!;
    const rows = [...facts.querySelectorAll(":scope > div")].map((row) => [
      row.querySelector("dt")?.textContent,
      row.querySelector("dd")?.textContent,
    ]);
    expect(rows).toEqual([
      ["Born", "1933, Καρυδούσα"],
      ["Died", "2015, Αθήνα"],
    ]);
  });
});

describe("the switches", () => {
  it("switching the language keeps the person and switches the texts", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await expect.poll(() => captions(screen)).toContain("Parents");
    expect(document.title).toBe("Δήμος Καρύδας · Family tree");
    await userEvent.click(screen.getByRole("radio", { name: "Ελληνικά" }));
    await expect.poll(() => captions(screen)).toContain("Γονείς");
    expect(document.documentElement.lang).toBe("el");
    expect(document.title).toBe("Δήμος Καρύδας · Οικογενειακό δέντρο");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=el");
    await expect.element(heading(screen, "Δήμος Καρύδας")).toBeVisible();
    await expect.element(screen.getByRole("heading", { level: 1, name: "Οικογενειακό δέντρο" })).toBeVisible();
    // The card's texts switch too, and the people's links keep the new language.
    const card = () => screen.container.querySelector<HTMLElement>("[data-focus]")!;
    await expect.poll(() => card().textContent).toContain("Γέννηση");
    expect(card().textContent).toContain("Συγγένεια με: Λέων Καρύδας");
    expect(card().textContent).toContain("Παππούς");
    expect(screen.container.querySelector('a[data-person="I5"]')!.getAttribute("href")).toBe(
      "#person=I5&compare=I37&lang=el",
    );
  });

  it("the theme switch sets the tree's theme and remembers it", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    const root = () => document.querySelector(".ft-root")!;
    await expect.poll(() => root().getAttribute("data-ft-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("family-tree-demo:theme")).toBe("dark");
    screen.unmount();
    const again = open("#lang=en");
    await drawn(again, "Δήμος Καρύδας");
    await expect.element(again.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(root().getAttribute("data-ft-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("the whole page", () => {
  it.each(["en", "el"])("has no sideways scroll at 360px, in %s", async (lang) => {
    await page.viewport(360, 800);
    const screen = open(`#lang=${lang}`);
    await drawn(screen, "Δήμος Καρύδας");
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
  });

  it.each([
    [360, "light"],
    [360, "dark"],
    [1280, "light"],
    [1280, "dark"],
  ])("axe finds nothing at %ipx, %s", async (px, theme) => {
    localStorage.setItem("family-tree-demo:theme", theme);
    // The whole page in the window: axe leaves the contrast of anything outside it unchecked.
    await page.viewport(px, 4000);
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    expect(document.documentElement.dataset.theme).toBe(theme);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    expect(await violations()).toEqual([]);
    // axe cannot see through an SVG, so it leaves the contrast of the text over the lines' layer
    // unchecked. That layer is transparent but for the lines: without it, the text must pass too.
    screen.container.querySelector<SVGSVGElement>("svg.ft-links")!.style.display = "none";
    expect(await violations()).toEqual([]);
  });
});

/** The text field of a picker, found by its label. */
const picker = (screen: Screen, label: string) => screen.getByLabelText(label);

/** Types a text into a picker and commits it (Enter fires `change`). */
async function typeInto(screen: Screen, label: string, text: string): Promise<void> {
  await userEvent.fill(picker(screen, label), text);
  await userEvent.keyboard("{Enter}");
}

/** The card of the person in the middle. */
const card = (screen: Screen) => screen.container.querySelector<HTMLElement>("[data-focus]")!;

describe("how two people are related", () => {
  it("the card says how Δήμος is related to Λέων", async () => {
    const screen = open("#lang=el");
    await drawn(screen, "Δήμος Καρύδας");
    await expect.poll(() => card(screen).textContent).toContain("Συγγένεια με: Λέων Καρύδας");
    expect(card(screen).textContent).toContain("Παππούς");
    expect(card(screen).textContent).toContain("Συγγένεια εξ αίματος σε ευθεία γραμμή, 2ου βαθμού");
  });

  it("a couple who are also cousins", async () => {
    const screen = open("#person=I17&compare=I14&lang=en");
    await drawn(screen, "Ρέα Βλαστού");
    await expect.poll(() => card(screen).textContent).toContain("Wife");
    expect(card(screen).textContent).toContain("Also: Second cousin");
    expect(card(screen).textContent).not.toMatch(/degree/i);
  });

  it("picking the compare person", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await typeInto(screen, "Relationships to", "Βασίλης Καρύδας (1909)");
    await expect.poll(() => card(screen).textContent).toContain("Relationship to Βασίλης Καρύδας");
    expect(card(screen).textContent).toContain("Son");
    expect(location.hash).toBe("#person=I14&compare=I5&lang=en");
  });

  it("an unknown name in a picker says so", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await typeInto(screen, "Relationships to", "Κανείς");
    await expect.element(screen.getByRole("alert")).toHaveTextContent("Pick a name from the list.");
    expect(heading(screen, "Δήμος Καρύδας").element()).toBeTruthy();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("picking the person moves the tree", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Δήμος Καρύδας");
    await typeInto(screen, "Person in the middle", "Λέων Καρύδας (1996)");
    await expect.element(heading(screen, "Λέων Καρύδας")).toBeVisible();
    expect(location.hash).toBe("#person=I37&compare=I37&lang=en");
    await expect.poll(() => card(screen).textContent).toContain("Everyone is compared with this person.");
  });

  it("compare everyone with this person", async () => {
    const screen = open("#person=I5&lang=en");
    await drawn(screen, "Βασίλης Καρύδας");
    await userEvent.click(screen.getByRole("button", { name: "Compare everyone with this person" }));
    expect(location.hash).toBe("#person=I5&compare=I5&lang=en");
    await expect.element(picker(screen, "Relationships to")).toHaveValue("Βασίλης Καρύδας (1909)");
    expect(card(screen).querySelector("button")).toBeNull();
  });

  it("an unknown compare in the hash takes the start", async () => {
    const screen = open("#person=I5&compare=I999&lang=en");
    await drawn(screen, "Βασίλης Καρύδας");
    expect(location.hash).toBe("#person=I5&compare=I37&lang=en");
    await expect.element(picker(screen, "Relationships to")).toHaveValue("Λέων Καρύδας (1996)");
  });

  it("a long relation fits a 360px phone", async () => {
    await page.viewport(360, 4000);
    const screen = open("#person=I38&compare=I31&lang=el");
    await expect.poll(() => card(screen)).not.toBeNull();
    await expect.poll(() => card(screen).textContent).toContain("Κόρη της τρίτης εξαδέλφης");
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
    expect(await violations()).toEqual([]);
  });
});
