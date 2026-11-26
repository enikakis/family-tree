import { page, userEvent } from "@vitest/browser/context";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import type { FamilyInput } from "../family";
import { el } from "../locales/el";
import { input, person, type TestPerson, type TestUnion } from "../testing/fixtures";
import { FamilyTree, type FamilyTreeProps } from "./FamilyTree";

type Props = Partial<FamilyTreeProps<TestPerson, TestUnion>>;

/** The test family's tree in Greek, in a 1280px-wide wrapper, with any of its props replaced. */
function tree(props: Props = {}): ReactNode {
  return (
    <div style={{ width: "1280px" }}>
      <FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} {...props} />
    </div>
  );
}

/** The tree between tall blocks, so the page scrolls well past it both ways. */
function tall(props: Props = {}, above = 1500): ReactNode {
  return (
    <>
      <div style={{ height: `${above}px` }} />
      {tree(props)}
      <div style={{ height: "3000px" }} />
    </>
  );
}

/** An app that keeps the focus person in its state and moves the tree when someone is opened. */
function App() {
  const [focus, setFocus] = useState("nikos");
  return tall({ focus, onOpen: setFocus });
}

/** The root font size in px. */
const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** How far below the top of the window the person's card is, in px. */
const cardTop = (container: HTMLElement) =>
  container.querySelector("[data-focus]")?.getBoundingClientRect().top ?? Number.NaN;

/** Where a move leaves the card: a third of the window (0.34) below its top, at most 15rem. */
const resting = () => Math.min(window.innerHeight * 0.34, 15 * rem());

/** The test family with eleven children added to Anna, so her list has «show more». */
function withManyChildren(): FamilyInput<TestPerson, TestUnion> {
  const kids = Array.from({ length: 11 }, (_, i) => person(`kid${i}`, `Παιδί${i}`, "male", 1980 + i));
  return {
    ...input,
    people: [...input.people, ...kids],
    parents: [...(input.parents ?? []), ...kids.map((kid): [string, string] => ["anna", kid.id])],
  };
}

/** The view-transition names on the avatars of a container, by the person each avatar shows. */
function avatarNames(container: Element, focus: string): Map<string, string> {
  const names = new Map<string, string>();
  for (const avatar of container.querySelectorAll<HTMLElement>(".ft-avatar")) {
    const name = avatar.style.getPropertyValue("view-transition-name");
    if (!name) continue;
    const who = avatar.closest("a[data-person]")?.getAttribute("data-person") ?? focus;
    expect(names.has(who), `${who} has one name`).toBe(false);
    names.set(who, name);
  }
  return names;
}

afterEach(() => {
  vi.restoreAllMocks();
  window.scrollTo({ top: 0, behavior: "instant" });
});

describe("after moving to another person", () => {
  it.each([
    [600, "a third of the window"],
    [1000, "15rem"],
  ])("scrolls a %ipx-high window so the person's card is %s below its top", async (height) => {
    await page.viewport(1280, height);
    const screen = render(tall());
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeInTheDocument();
    screen.rerender(tall({ focus: "giorgis" }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Γιώργης Παπαδόπουλος" })).toBeInTheDocument();
    await expect.poll(() => Math.abs(cardTop(screen.container) - resting())).toBeLessThanOrEqual(1);
    expect(window.scrollY).toBeGreaterThan(0);
  });

  it("scrolls to the top of the page when the card is nearer to it than that", async () => {
    await page.viewport(1280, 600);
    const screen = render(tall({}, 0));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeInTheDocument();
    window.scrollTo({ top: 800, behavior: "instant" });
    expect(window.scrollY).toBe(800);
    // Γιάννης has no recorded parents, so his card is at the top of the tree.
    screen.rerender(tall({ focus: "yiannis" }, 0));
    await expect.poll(() => window.scrollY).toBe(0);
  });

  it("scrolls the app's own scroll container the same way, not only the window", async () => {
    await page.viewport(1280, 700);
    // An app whose content scrolls in a box shorter than the window, so the window cannot scroll.
    const inScroller = (props: Props = {}) => (
      <div data-testid="scroller" style={{ height: "600px", overflow: "auto" }}>
        {tall(props)}
      </div>
    );
    const screen = render(inScroller());
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeInTheDocument();
    screen.rerender(inScroller({ focus: "giorgis" }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Γιώργης Παπαδόπουλος" })).toBeInTheDocument();
    const scroller = screen.getByTestId("scroller").element();
    const inside = () => cardTop(screen.container) - scroller.getBoundingClientRect().top;
    await expect.poll(() => Math.abs(inside() - resting())).toBeLessThanOrEqual(1);
    expect(scroller.scrollTop).toBeGreaterThan(0);
  });

  it("moves keyboard focus to the person's name", async () => {
    const screen = render(tree());
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeVisible();
    screen.rerender(tree({ focus: "giorgis" }));
    const heading = screen.getByRole("heading", { level: 2, name: "Γιώργης Παπαδόπουλος" });
    await expect.element(heading).toHaveFocus();
  });

  it("neither scrolls nor moves focus on the first drawing", async () => {
    await page.viewport(1280, 600);
    const screen = render(tall());
    const heading = screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" });
    await expect.element(heading).toBeInTheDocument();
    await expect.poll(() => screen.container.querySelectorAll("svg.ft-links path").length).toBeGreaterThan(0);
    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ["an empty focus", ""],
    ["an unknown id", "nobody"],
  ])("neither scrolls nor moves focus on the first drawing after %s, while the data loads", async (_, placeholder) => {
    await page.viewport(1280, 600);
    // An app that has neither its data nor the person yet, then both.
    const screen = render(tall({ data: { people: [] }, focus: placeholder }));
    await expect.element(screen.getByRole("region")).toBeInTheDocument();
    screen.rerender(tall());
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeInTheDocument();
    await expect.poll(() => screen.container.querySelectorAll("svg.ft-links path").length).toBeGreaterThan(0);
    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it("stays where the reader is when only the data changes", async () => {
    await page.viewport(1280, 600);
    const screen = render(tall());
    const link = screen.getByRole("link", { name: /^Γιώργης Παπαδόπουλος/ });
    await expect.element(link).toBeInTheDocument();
    window.scrollTo({ top: 700, behavior: "instant" });
    (link.element() as HTMLElement).focus({ preventScroll: true });
    const data = { ...input, people: [...input.people, person("solon", "Σόλων", "male", 1930)] };
    screen.rerender(tall({ data }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeInTheDocument();
    expect(document.activeElement).toBe(link.element());
    expect(window.scrollY).toBe(700);
  });

  it("moves to someone opened with a click, once the app shows them", async () => {
    await page.viewport(1280, 600);
    const screen = render(<App />);
    const link = screen.getByRole("link", { name: /^Γιώργης Παπαδόπουλος/ });
    await userEvent.click(link);
    const heading = screen.getByRole("heading", { level: 2, name: "Γιώργης Παπαδόπουλος" });
    await expect.element(heading).toHaveFocus();
    expect(Math.abs(cardTop(screen.container) - resting())).toBeLessThanOrEqual(1);
  });
});

describe("opening someone", () => {
  it("opens them inside a view transition, which the browser runs, so the avatars glide", async () => {
    let inside = false;
    const start = document.startViewTransition.bind(document);
    const spy = vi.spyOn(document, "startViewTransition").mockImplementation((update) =>
      start(() => {
        inside = true;
        try {
          return typeof update === "function" ? update() : undefined;
        } finally {
          inside = false;
        }
      }),
    );
    const opened: [string, boolean][] = [];
    function Moving() {
      const [focus, setFocus] = useState("giorgis");
      const onOpen = (id: string) => {
        opened.push([id, inside]);
        setFocus(id);
      };
      return tree({ focus, onOpen });
    }
    const screen = render(<Moving />);
    await userEvent.click(screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Μαρία Παπαδόπουλος" })).toBeVisible();
    expect(opened).toEqual([["maria", true]]);
    expect(spy).toHaveBeenCalledOnce();
    // The browser skips a transition with an invalid or repeated name, before or after; this one runs.
    await expect(spy.mock.results[0].value.ready).resolves.toBeUndefined();
  });

  it("never waits for what onOpen returns, such as a router's navigation promise", async () => {
    const spy = vi.spyOn(document, "startViewTransition");
    // A navigation that never settles: the page would stay frozen while the transition waited for it.
    const onOpen = vi.fn((_id: string) => new Promise<void>(() => {}));
    const screen = render(tree({ focus: "giorgis", onOpen }));
    await userEvent.click(screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ }));
    await expect.poll(() => onOpen.mock.calls).toEqual([["maria"]]);
    let updated = false;
    void spy.mock.results[0].value.updateCallbackDone.then(() => {
      updated = true;
    });
    await expect.poll(() => updated).toBe(true);
  });

  it("opens them at once when the reader asks for less motion", async () => {
    const spy = vi.spyOn(document, "startViewTransition");
    const matchMedia = window.matchMedia.bind(window);
    // "all" always matches: the reader prefers reduced motion; other queries are answered as usual.
    vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      matchMedia(query === "(prefers-reduced-motion: reduce)" ? "all" : query),
    );
    const onOpen = vi.fn();
    const screen = render(tree({ focus: "giorgis", onOpen }));
    await userEvent.click(screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ }));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("maria");
    expect(spy).not.toHaveBeenCalled();
  });

  it("opens them at once where the browser has no view transitions", async () => {
    Object.defineProperty(document, "startViewTransition", { value: undefined, configurable: true });
    onTestFinished(() => {
      Reflect.deleteProperty(document, "startViewTransition");
    });
    const onOpen = vi.fn();
    const screen = render(tree({ focus: "giorgis", onOpen }));
    await userEvent.click(screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ }));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("maria");
  });
});

describe("the avatars' view-transition names", () => {
  it("are valid names, one per person, even for ids that are not CSS identifiers", async () => {
    const ids = ["I 1", 'a"b', "@I1@", "1st"];
    const data: FamilyInput<TestPerson> = {
      people: [
        person(ids[0], "Γιάννης", "male", 1900),
        person(ids[1], "Σοφία", "female", 1905),
        person(ids[2], "Νίκος", "male", 1930),
        person(ids[3], "Άννα", "female", 1960),
      ],
      parents: [
        [ids[0], ids[2]],
        [ids[1], ids[2]],
        [ids[2], ids[3]],
      ],
    };
    const screen = render(
      <div style={{ width: "1280px" }}>
        <FamilyTree data={data} focus={ids[2]} locale={el} href={(id) => `#/${encodeURIComponent(id)}`} />
      </div>,
    );
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeVisible();
    const names = avatarNames(screen.container, ids[2]);
    expect([...names.keys()].sort()).toEqual([...ids].sort());
    expect(new Set(names.values()).size).toBe(names.size);
    for (const [who, name] of names) {
      expect(name, who).toMatch(/^[A-Za-z][\w-]*$/);
      expect(CSS.supports("view-transition-name", name), name).toBe(true);
      const avatar = [...screen.container.querySelectorAll<HTMLElement>(".ft-avatar")].find(
        (element) => element.style.getPropertyValue("view-transition-name") === name,
      );
      expect(getComputedStyle(avatar!).getPropertyValue("view-transition-name")).toBe(name);
      expect(getComputedStyle(avatar!).getPropertyValue("view-transition-class")).toBe("ft-person");
    }
  });

  it("stay the same for a person when the tree moves, so their avatar glides to its new place", async () => {
    const screen = render(tree());
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeVisible();
    const before = avatarNames(screen.container, "nikos");
    screen.rerender(tree({ focus: "giorgis" }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Γιώργης Παπαδόπουλος" })).toBeVisible();
    const after = avatarNames(screen.container, "giorgis");
    const both = [...before.keys()].filter((who) => after.has(who));
    expect(both).toEqual(expect.arrayContaining(["nikos", "giorgis", "maria", "manolis", "eleni"]));
    for (const who of both) expect(after.get(who), who).toBe(before.get(who));
  });

  it("differ between two trees on one page", async () => {
    const screen = render(
      <>
        {tree({ focus: "giorgis" })}
        {tree({ focus: "giorgis" })}
      </>,
    );
    await expect.element(screen.getByRole("heading", { level: 2 }).nth(1)).toBeVisible();
    const [first, second] = [...screen.container.querySelectorAll(".ft-root")].map((root) =>
      avatarNames(root, "giorgis"),
    );
    expect(first.size).toBeGreaterThan(5);
    expect([...first.keys()].sort()).toEqual([...second.keys()].sort());
    const all = [...first.values(), ...second.values()];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("the keyboard", () => {
  it("reaches every person link with Tab, in page order", async () => {
    const screen = render(tree({ focus: "giorgis" }));
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const root = screen.container.querySelector(".ft-root")!;
    const links = [...root.querySelectorAll("a[data-person]")];
    expect(links.length).toBeGreaterThan(8);
    const reached: number[] = [];
    for (let i = 0; i <= links.length + 10; i++) {
      await userEvent.tab();
      const active = document.activeElement;
      if (!active || !root.contains(active)) break;
      if (active.matches("a[data-person]")) reached.push(links.indexOf(active));
    }
    expect(reached).toEqual(links.map((_, i) => i));
  });

  it("opens a link with Enter", async () => {
    const onOpen = vi.fn();
    const screen = render(tree({ focus: "giorgis", onOpen }));
    const chip = screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ });
    await expect.element(chip).toBeVisible();
    (chip.element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onOpen.mock.calls).toEqual([["maria"]]);
  });

  it("goes on from «show more» to the first child it revealed", async () => {
    const screen = render(tree({ focus: "anna", data: withManyChildren() }));
    const button = screen.getByRole("button", { name: "Εμφάνιση ακόμη 3" });
    await expect.element(button).toBeVisible();
    (button.element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement?.getAttribute("data-person")).toBe("kid8");
    expect(document.activeElement?.matches(".ft-chip")).toBe(true);
  });
});
