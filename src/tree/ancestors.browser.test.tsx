import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import type { FamilyInput } from "../family";
import { el } from "../locales/el";
import { input, person, type TestPerson, type TestUnion } from "../testing/fixtures";
import { FamilyTree, type FamilyTreeProps } from "./FamilyTree";

/** The test family's tree in Greek, in a wrapper of the given width in px. */
function tree(px: number, props: Partial<FamilyTreeProps<TestPerson, TestUnion>> = {}): ReactNode {
  return (
    <div style={{ width: `${px}px` }}>
      <FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} {...props} />
    </div>
  );
}

/** The ancestors' couples as `[generation, mode]`, in page order. */
async function couples(screen: ReturnType<typeof render>) {
  await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
  return [...screen.container.querySelectorAll<HTMLElement>(".ft-couple")].map((couple) => ({
    gen: Number(couple.dataset.gen),
    mode: couple.classList.contains("ft-mini") ? "mini" : couple.classList.contains("ft-mid") ? "mid" : "full",
  }));
}

/* The widths below are what the tree measures: the wrapper minus the side gutters (1.5rem on the
   left below 60rem, 8rem each side from 60rem), in rem of 16px. The expected generations and modes
   were computed once from `pickAncestors(family, "nikos", width)` at 21rem (360px), 46.5rem (768px)
   and 64rem (1280px). */
describe("the ancestors", () => {
  it("show three generations, all full, at 1280px", async () => {
    const found = await couples(render(tree(1280)));
    const gens = new Set(found.map((c) => c.gen));
    expect([...gens].sort()).toEqual([1, 2, 3]);
    expect(found.every((c) => c.mode === "full")).toBe(true);
  });

  it("show three generations, all full, at 768px", async () => {
    const found = await couples(render(tree(768)));
    expect(new Set(found.map((c) => c.gen))).toEqual(new Set([1, 2, 3]));
    expect(found.every((c) => c.mode === "full")).toBe(true);
  });

  it("show three generations at 360px, and only the top row is given names", async () => {
    const found = await couples(render(tree(360)));
    expect(found).toEqual([
      { gen: 1, mode: "full" },
      { gen: 2, mode: "full" },
      { gen: 3, mode: "mini" },
      { gen: 3, mode: "mini" },
    ]);
  });

  it("name each couple for the screen readers, father left of mother", async () => {
    const screen = render(tree(1280));
    await couples(screen);
    const parents = screen.container.querySelector<HTMLElement>('[data-gen="1"]');
    expect(parents?.querySelector(".ft-sr-only")?.textContent).toBe("Νίκος Παπαδόπουλος, οι γονείς: ");
    const [first, second] = [...(parents?.querySelectorAll<HTMLElement>("a[data-person]") ?? [])];
    expect([first.dataset.person, second.dataset.person]).toEqual(["giorgis", "maria"]);
    expect(first.getBoundingClientRect().left).toBeLessThan(second.getBoundingClientRect().left);
  });

  // 184px is 10rem of tree: three of the grandson's four generations fit (pickAncestors).
  it("mark a top-row parent whose parents did not fit, for the screen readers too", async () => {
    const screen = render(tree(184, { focus: "grandson" }));
    const found = await couples(screen);
    const top = Math.max(...found.map((c) => c.gen));
    const marks = [...screen.container.querySelectorAll(`[data-gen="${top}"] .ft-more-ancestors`)];
    expect(marks.length).toBeGreaterThan(0);
    const link = marks[0].closest("a");
    expect(link?.querySelector(".ft-sr-only")?.textContent).toBe(` ${el.moreAncestors}`);
    expect(screen.container.querySelectorAll('[data-gen="1"] .ft-more-ancestors')).toHaveLength(0);
  });

  it("draw nothing for a person with no known parents", async () => {
    const screen = render(tree(1280, { focus: "yiannis" }));
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    expect(screen.container.querySelector(".ft-ancestors")).toBeNull();
  });
});

describe("the siblings", () => {
  it("tag a half-sibling", async () => {
    const screen = render(tree(1280, { focus: "vasilis" }));
    const chip = screen.getByRole("link", { name: /^Χρυσάνθη Παπαδόπουλος/ });
    await expect.element(chip).toHaveAttribute("data-person", "chrysa");
    await expect.element(chip).toHaveTextContent("ετεροθαλής");
  });

  it("put the older sibling on the left, under one caption", async () => {
    const screen = render(tree(1280, { focus: "manolis" }));
    const chip = screen.getByRole("link", { name: /^Αντώνης Παπαδόπουλος/ });
    await expect.element(chip).toHaveAttribute("data-person", "antonis");
    expect(chip.element().closest("li")?.classList.contains("ft-left")).toBe(true);
    const section = screen.container.querySelector(".ft-siblings");
    const captions = [...(section?.querySelectorAll(".ft-caption") ?? [])];
    expect(captions.map((c) => c.textContent)).toEqual([el.siblings]);
    expect(captions[0].classList.contains("ft-caption-left")).toBe(true);
  });

  /** The test family with more children of Μανώλης and Ελένη, Γιώργης's siblings. */
  const withSiblings = (...siblings: TestPerson[]): FamilyInput<TestPerson, TestUnion> => ({
    ...input,
    people: [...input.people, ...siblings],
    parents: [
      ...(input.parents ?? []),
      ...siblings.flatMap((sibling): [string, string][] => [
        ["manolis", sibling.id],
        ["eleni", sibling.id],
      ]),
    ],
  });

  /** The siblings' captions as `[text, side]`, and the people on each side, in page order. */
  const sides = (screen: ReturnType<typeof render>) => {
    const section = screen.container.querySelector(".ft-siblings")!;
    const people = (side: string) =>
      [...section.querySelectorAll(`.${side} a[data-person]`)].map((link) => link.getAttribute("data-person"));
    return {
      captions: [...section.querySelectorAll(".ft-caption")].map((caption) => [
        caption.textContent,
        caption.classList.contains("ft-caption-right") ? "right" : "left",
      ]),
      left: people("ft-left"),
      right: people("ft-right"),
    };
  };

  it("put the younger siblings on the right, under their own caption, when the older are on the left", async () => {
    const data = withSiblings(person("theodora", "Θεοδώρα", "female", 1918));
    const screen = render(tree(1280, { focus: "giorgis", data }));
    await expect.element(screen.getByRole("link", { name: /^Κώστας Παπαδόπουλος/ })).toBeVisible();
    expect(sides(screen)).toEqual({
      captions: [
        [el.olderSiblings, "left"],
        [el.youngerSiblings, "right"],
      ],
      left: ["theodora"],
      right: ["kostas"],
    });
  });

  it("put those of unknown order on the right, after the younger, and call that side «siblings»", async () => {
    const data = withSiblings(person("theodora", "Θεοδώρα", "female", 1918), person("eirini", "Ειρήνη", "female"));
    const screen = render(tree(1280, { focus: "giorgis", data }));
    await expect.element(screen.getByRole("link", { name: /^Ειρήνη Παπαδόπουλος/ })).toBeVisible();
    expect(sides(screen)).toEqual({
      captions: [
        [el.olderSiblings, "left"],
        [el.siblings, "right"],
      ],
      left: ["theodora"],
      right: ["kostas", "eirini"],
    });
  });

  it("are drawn between the ancestors and the person", async () => {
    const screen = render(tree(1280, { focus: "manolis" }));
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const order = [...screen.container.querySelectorAll(".ft-tree > section")].map((s) => s.className);
    expect(order).toEqual(["ft-ancestors", "ft-siblings", "ft-focus", "ft-descendants ft-branching"]);
  });
});
