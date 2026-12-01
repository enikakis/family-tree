import { page, userEvent } from "@vitest/browser/context";
import axe from "axe-core";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-react";
import "@enikakis99/family-tree/style.css";
import "./style.css";
import { App } from "./App";
import { TreeBoundary } from "./TreeBoundary";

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
    await drawn(screen, "Dimos Karydas");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("clicking a parent moves there and back returns", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await userEvent.click(screen.getByRole("link", { name: /^Vasilis Karydas/ }));
    await expect.element(heading(screen, "Vasilis Karydas")).toBeVisible();
    expect(location.hash).toBe("#person=I5&compare=I37&lang=en");
    history.back();
    await expect.element(heading(screen, "Dimos Karydas")).toBeVisible();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("every person's link keeps compare and language", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    const link = screen.container.querySelector<HTMLAnchorElement>('a[data-person="I5"]')!;
    expect(link.href.endsWith("#person=I5&compare=I37&lang=en")).toBe(true);
  });

  it("the facts show birth and death with places", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    const facts = screen.container.querySelector("[data-focus] dl.ft-facts")!;
    const rows = [...facts.querySelectorAll(":scope > div")].map((row) => [
      row.querySelector("dt")?.textContent,
      row.querySelector("dd")?.textContent,
    ]);
    expect(rows).toEqual([
      ["Born", "1933, Karydousa"],
      ["Died", "2015, Athens"],
    ]);
  });
});

describe("the switches", () => {
  it("switching the language keeps the person and switches the texts and the names' letters", async () => {
    // Neither of the two is the sample's start (Dimos, compared with Leon).
    const screen = open("#person=I5&compare=I17&lang=en");
    await drawn(screen, "Vasilis Karydas");
    await expect.poll(() => captions(screen)).toContain("Parents");
    expect(document.title).toBe("Vasilis Karydas · Family tree");
    await userEvent.click(screen.getByRole("radio", { name: "Ελληνικά" }));
    await expect.poll(() => captions(screen)).toContain("Γονείς");
    expect(document.documentElement.lang).toBe("el");
    await expect.element(heading(screen, "Βασίλης Καρύδας")).toBeVisible();
    expect(document.title).toBe("Βασίλης Καρύδας · Οικογενειακό δέντρο");
    expect(location.hash).toBe("#person=I5&compare=I17&lang=el");
    await expect.element(screen.getByRole("heading", { level: 1, name: "Οικογενειακό δέντρο" })).toBeVisible();
    // The card's texts switch too, and the people's links keep the new language.
    const card = () => screen.container.querySelector<HTMLElement>("[data-focus]")!;
    await expect.poll(() => card().textContent).toContain("Γέννηση");
    expect(card().textContent).toContain("Συγγένεια με: Ρέα Βλαστού");
    expect(screen.container.querySelector('a[data-person="I14"]')!.getAttribute("href")).toBe(
      "#person=I14&compare=I17&lang=el",
    );
    // And back: the same two people, in Latin letters again.
    await userEvent.click(screen.getByRole("radio", { name: "English" }));
    await expect.element(heading(screen, "Vasilis Karydas")).toBeVisible();
    await expect.poll(() => card().textContent).toContain("Relationship to Rea Vlastou");
    expect(location.hash).toBe("#person=I5&compare=I17&lang=en");
  });

  it("marks the names with the sample's language", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    expect(heading(screen, "Dimos Karydas").element().closest("[lang]")!.getAttribute("lang")).toBe("en");
    await userEvent.click(screen.getByRole("radio", { name: "Ελληνικά" }));
    await expect.element(heading(screen, "Δήμος Καρύδας")).toBeVisible();
    expect(heading(screen, "Δήμος Καρύδας").element().closest("[lang]")!.getAttribute("lang")).toBe("el");
  });

  it("the theme switch sets the tree's theme and remembers it", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    const root = () => document.querySelector(".ft-root")!;
    await expect.poll(() => root().getAttribute("data-ft-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("family-tree-demo:theme")).toBe("dark");
    screen.unmount();
    const again = open("#lang=en");
    await drawn(again, "Dimos Karydas");
    await expect.element(again.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(root().getAttribute("data-ft-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("the whole page", () => {
  it.each([
    ["en", "Dimos Karydas"],
    ["el", "Δήμος Καρύδας"],
  ])("has no sideways scroll at 360px, in %s", async (lang, name) => {
    await page.viewport(360, 800);
    const screen = open(`#lang=${lang}`);
    await drawn(screen, name);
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
    await drawn(screen, "Dimos Karydas");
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
    await drawn(screen, "Rea Vlastou");
    await expect.poll(() => card(screen).textContent).toContain("Wife");
    expect(card(screen).textContent).toContain("Also: Second cousin");
    expect(card(screen).textContent).not.toMatch(/degree/i);
  });

  it("picking the compare person", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await typeInto(screen, "Relationships to", "Vasilis Karydas (1909)");
    await expect.poll(() => card(screen).textContent).toContain("Relationship to Vasilis Karydas");
    expect(card(screen).textContent).toContain("Son");
    expect(location.hash).toBe("#person=I14&compare=I5&lang=en");
  });

  it("an unknown name in a picker says so", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    // A name of the family, but in Greek letters: the English sample spells it in Latin ones.
    await typeInto(screen, "Relationships to", "Δήμος Καρύδας");
    await expect.element(screen.getByRole("alert")).toHaveTextContent("Pick a name from the list.");
    expect(heading(screen, "Dimos Karydas").element()).toBeTruthy();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("a cleared picker shows its person again", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await typeInto(screen, "Person in the middle", "");
    await expect.element(picker(screen, "Person in the middle")).toHaveValue("Dimos Karydas (1933)");
    expect(screen.getByRole("alert").query()).toBeNull();
    // Only spaces, left with Tab, are nothing typed too.
    await userEvent.fill(picker(screen, "Person in the middle"), "   ");
    await userEvent.tab();
    await expect.element(picker(screen, "Person in the middle")).toHaveValue("Dimos Karydas (1933)");
    expect(screen.getByRole("alert").query()).toBeNull();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("picking the person moves the tree", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await typeInto(screen, "Person in the middle", "Leon Karydas (1996)");
    await expect.element(heading(screen, "Leon Karydas")).toBeVisible();
    expect(location.hash).toBe("#person=I37&compare=I37&lang=en");
    await expect.poll(() => card(screen).textContent).toContain("Everyone is compared with this person.");
  });

  it("compare everyone with this person", async () => {
    const screen = open("#person=I5&lang=en");
    await drawn(screen, "Vasilis Karydas");
    await userEvent.click(screen.getByRole("button", { name: "Compare everyone with this person" }));
    expect(location.hash).toBe("#person=I5&compare=I5&lang=en");
    await expect.element(picker(screen, "Relationships to")).toHaveValue("Vasilis Karydas (1909)");
    expect(card(screen).querySelector("button")).toBeNull();
  });

  it("an unknown compare in the hash takes the start", async () => {
    const screen = open("#person=I5&compare=I999&lang=en");
    await drawn(screen, "Vasilis Karydas");
    expect(location.hash).toBe("#person=I5&compare=I37&lang=en");
    await expect.element(picker(screen, "Relationships to")).toHaveValue("Leon Karydas (1996)");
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

// History moves the person; the language and the compared person are the page's settings.
describe("going back", () => {
  it("keeps the language picked since", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await userEvent.click(screen.getByRole("link", { name: /^Vasilis Karydas/ }));
    await expect.element(heading(screen, "Vasilis Karydas")).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: "Ελληνικά" }));
    expect(location.hash).toBe("#person=I5&compare=I37&lang=el");
    history.back();
    await expect.element(heading(screen, "Δήμος Καρύδας")).toBeVisible();
    await expect.element(screen.getByRole("radio", { name: "Ελληνικά" })).toBeChecked();
    await expect.poll(() => captions(screen)).toContain("Γονείς");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=el");
  });

  it("keeps the person compared with since", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await userEvent.click(screen.getByRole("link", { name: /^Vasilis Karydas/ }));
    await expect.element(heading(screen, "Vasilis Karydas")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Compare everyone with this person" }));
    expect(location.hash).toBe("#person=I5&compare=I5&lang=en");
    history.back();
    await expect.element(heading(screen, "Dimos Karydas")).toBeVisible();
    await expect.poll(() => card(screen).textContent).toContain("Relationship to Vasilis Karydas");
    expect(card(screen).textContent).toContain("Son");
    expect(location.hash).toBe("#person=I14&compare=I5&lang=en");
    await expect.element(picker(screen, "Relationships to")).toHaveValue("Vasilis Karydas (1909)");
  });
});

/** A GEDCOM file of a few people: `people` are [id, name, sex] (name and sex may be left out), `families` [husband, wife, ...children]. */
function ged(people: [string, string | null, string | null][], families: string[][]): string {
  const lines = ["0 HEAD", "1 CHAR UTF-8"];
  for (const [id, name, sex] of people) {
    lines.push(`0 @${id}@ INDI`);
    if (name !== null) lines.push(`1 NAME ${name}`);
    if (sex !== null) lines.push(`1 SEX ${sex}`);
  }
  families.forEach(([husband, wife, ...children], i) => {
    lines.push(`0 @F${i + 1}@ FAM`, `1 HUSB @${husband}@`, `1 WIFE @${wife}@`);
    for (const child of children) lines.push(`1 CHIL @${child}@`);
  });
  lines.push("0 TRLR");
  return lines.join("\n");
}

/** Three generations of the invented Παπαδόπουλος family; the middle person is Γιώργος. */
const threeGenerations = (ids: [string, string, string, string, string]) =>
  ged(
    [
      [ids[0], "Νίκος /Παπαδόπουλος/", "M"],
      [ids[1], "Μαρία /Παπαδοπούλου/", "F"],
      [ids[2], "Γιώργος /Παπαδόπουλος/", "M"],
      [ids[3], "Ελένη /Παπαδοπούλου/", "F"],
      [ids[4], "Άννα /Παπαδοπούλου/", "F"],
    ],
    [
      [ids[0], ids[1], ids[2]],
      [ids[2], ids[3], ids[4]],
    ],
  );

const gedFile = (text: string, name = "papadopoulos.ged") => new File([text], name, { type: "text/plain" });

/** Opens a file through the page's file input. */
async function upload(screen: Screen, file: File): Promise<void> {
  await userEvent.upload(screen.getByLabelText("GEDCOM file").or(screen.getByLabelText("Αρχείο GEDCOM")), file);
}

const status = (screen: Screen) => screen.getByRole("status");

/** The "Try your own tree" section: the file input, the status, and a file's problems. */
const ownSection = (screen: Screen) => screen.getByRole("region", { name: "Try your own tree" });

describe("your own file", () => {
  it("opens a visitor's file on its start person", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    await expect.element(status(screen)).toHaveTextContent("Loaded papadopoulos.ged. No problems found.");
    await expect.element(screen.getByText("papadopoulos.ged: 5 people, read in your browser.")).toBeVisible();
    expect(document.title).toBe("Your tree · Family tree");
    expect(location.hash).toBe("#person=P3&compare=P1&lang=en");
    await expect.element(screen.getByRole("button", { name: "Back to the sample family" })).toBeVisible();
  });

  it("a file that reuses the sample's ids still opens on its start person", async () => {
    const screen = open("#person=I14&compare=I37&lang=en");
    await drawn(screen, "Dimos Karydas");
    // I14 is the grandchild here, not the start person.
    await upload(screen, gedFile(threeGenerations(["I1", "I2", "I3", "I4", "I14"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    expect(location.hash).toBe("#person=I3&compare=I1&lang=en");
    await userEvent.click(screen.getByRole("button", { name: "Back to the sample family" }));
    await drawn(screen, "Dimos Karydas");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
  });

  it("a file with problems lists them", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    // A parent cycle, and a person with no NAME and no SEX.
    const text = ged(
      [
        ["P1", "Νίκος /Παπαδόπουλος/", "M"],
        ["P2", "Μαρία /Παπαδοπούλου/", "F"],
        ["P3", null, null],
      ],
      [
        ["P1", "P3", "P2"],
        ["P2", "P3", "P1"],
      ],
    );
    await upload(screen, gedFile(text));
    await expect.element(status(screen)).toHaveTextContent(/\d+ problems? found in the file/);
    await expect.element(ownSection(screen)).toHaveTextContent("Links that cannot be used are skipped");
    const items = ownSection(screen).element().querySelectorAll("li");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.closest("[lang]")?.getAttribute("lang")).toBe("en");
    // The tree still shows.
    expect(screen.container.querySelector("[data-focus]")).not.toBeNull();
  });

  it("lists at most 20 problems, after a status that only sums them up", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    // A father and his son, and links to 25 children the file does not have: one problem each.
    const lines = ["0 HEAD", "1 CHAR UTF-8"];
    lines.push("0 @P1@ INDI", "1 NAME Νίκος /Παπαδόπουλος/", "1 SEX M");
    lines.push("0 @P2@ INDI", "1 NAME Γιώργος /Παπαδόπουλος/", "1 SEX M");
    lines.push("0 @F1@ FAM", "1 HUSB @P1@", "1 CHIL @P2@");
    for (let i = 1; i <= 25; i++) lines.push(`1 CHIL @X${i}@`);
    lines.push("0 TRLR");
    await upload(screen, gedFile(lines.join("\n")));
    await expect.element(status(screen)).toHaveTextContent("25 problems found in the file");
    expect(status(screen).element().textContent).toBe("25 problems found in the file");
    expect(ownSection(screen).element().querySelectorAll("li")).toHaveLength(20);
    await expect.element(screen.getByText("and 5 more")).toBeVisible();
  });

  it("a file without people keeps the family", async () => {
    const screen = open("#lang=el");
    await drawn(screen, "Δήμος Καρύδας");
    await upload(screen, gedFile("0 HEAD\n0 TRLR", "empty.ged"));
    await expect.element(status(screen)).toHaveTextContent("Δεν βρέθηκαν πρόσωπα στο empty.ged. Είναι αρχείο GEDCOM;");
    await expect.element(heading(screen, "Δήμος Καρύδας")).toBeVisible();
    expect(screen.container.textContent).toContain("Η οικογένεια Καρύδα: 42");
  });

  it("a file that cannot be read keeps the family", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    const text = vi.spyOn(Blob.prototype, "text").mockRejectedValue(new Error("unreadable"));
    try {
      await upload(screen, gedFile("x", "broken.ged"));
      await expect.element(status(screen)).toHaveTextContent("broken.ged could not be read. Try opening it again.");
    } finally {
      text.mockRestore();
    }
    await expect.element(heading(screen, "Dimos Karydas")).toBeVisible();
  });

  it("back to the sample", async () => {
    const screen = open("#lang=el");
    await drawn(screen, "Δήμος Καρύδας");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    await userEvent.click(screen.getByRole("button", { name: "Πίσω στην οικογένεια του δείγματος" }));
    await drawn(screen, "Δήμος Καρύδας");
    expect(location.hash).toBe("#person=I14&compare=I37&lang=el");
    expect(status(screen).element().textContent).toBe("Επέστρεψε η οικογένεια του δείγματος.");
    expect(screen.getByRole("button", { name: "Πίσω στην οικογένεια του δείγματος" }).query()).toBeNull();
  });

  it("back to the sample from the keyboard leaves the focus on the file input and says so", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    (screen.getByRole("button", { name: "Back to the sample family" }).element() as HTMLButtonElement).focus();
    await userEvent.keyboard("{Enter}");
    await drawn(screen, "Dimos Karydas");
    await expect.element(status(screen)).toHaveTextContent("The sample family is back.");
    expect(document.activeElement).toBe(screen.getByLabelText("GEDCOM file").element());
  });

  it("a sample link works after a file was open", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    location.hash = "#person=I5&compare=I37";
    await expect.poll(() => location.hash).toBe("#person=P3&compare=P1&lang=en");
    await expect.element(heading(screen, "Γιώργος Παπαδόπουλος")).toBeVisible();
  });

  it("offers the sample file for download", async () => {
    const screen = open("#lang=en");
    const link = screen.getByRole("link", { name: "Download the sample file" }).element() as HTMLAnchorElement;
    expect(link.download).toBe("karydas.ged");
    const body = await (await fetch(link.href)).text();
    expect(body).toContain("1 NAME Dimos /Karydas/");
  });

  it("offers the Greek sample file in Greek", async () => {
    const screen = open("#lang=el");
    const link = screen.getByRole("link", { name: "Κατέβασε το αρχείο του δείγματος" }).element() as HTMLAnchorElement;
    const body = await (await fetch(link.href)).text();
    expect(body).toContain("1 NAME Δήμος /Καρύδας/");
  });

  it("a visitor's file stays on show when the language changes", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    await userEvent.click(screen.getByRole("radio", { name: "Ελληνικά" }));
    await expect.poll(() => captions(screen)).toContain("Γονείς");
    await expect.element(heading(screen, "Γιώργος Παπαδόπουλος")).toBeVisible();
    expect(location.hash).toBe("#person=P3&compare=P1&lang=el");
    expect(screen.container.textContent).toMatch(/papadopoulos\.ged: \d+ πρόσωπα, διαβάστηκε στον browser σου\./);
  });

  it("the sample comes back in the page's language", async () => {
    const screen = open("#lang=en");
    await drawn(screen, "Dimos Karydas");
    await upload(screen, gedFile(threeGenerations(["P1", "P2", "P3", "P4", "P5"])));
    await drawn(screen, "Γιώργος Παπαδόπουλος");
    await userEvent.click(screen.getByRole("button", { name: "Back to the sample family" }));
    await drawn(screen, "Dimos Karydas");
  });

  it("fits a 360px phone with the problems list open, in light and dark", async () => {
    await page.viewport(360, 4000);
    const text = ged(
      [
        ["P1", "Νίκος /Παπαδόπουλος/", "M"],
        ["P2", "Μαρία /Παπαδοπούλου/", "F"],
        ["P3", null, null],
      ],
      [
        ["P1", "P3", "P2"],
        ["P2", "P3", "P1"],
      ],
    );
    for (const theme of ["light", "dark"]) {
      localStorage.setItem("family-tree-demo:theme", theme);
      const screen = open("#lang=en");
      await drawn(screen, "Dimos Karydas");
      await upload(screen, gedFile(text, "a-very-long-name-for-a-family-tree-file-papadopoulos-and-more.ged"));
      await expect.element(status(screen)).toHaveTextContent(/problems? found in the file/);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
      expect(await violations()).toEqual([]);
      screen.unmount();
    }
  });
});

describe("TreeBoundary", () => {
  it("reports a render error once and renders nothing", async () => {
    const onError = vi.fn();
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = (): never => {
      throw new Error("boom");
    };
    try {
      const screen = render(
        <TreeBoundary onError={onError}>
          <Boom />
        </TreeBoundary>,
      );
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0]![0]).toBeInstanceOf(Error);
      expect(screen.container.textContent).toBe("");
    } finally {
      quiet.mockRestore();
    }
  });
});
