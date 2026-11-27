import { userEvent } from "@vitest/browser/context";
import type { ReactNode } from "react";
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import type { FamilyInput } from "../family";
import { el } from "../locales/el";
import { input, person, type TestPerson, type TestUnion } from "../testing/fixtures";
import { FamilyTree } from "./FamilyTree";

/** The test family with more people and parent links added. */
function extended(people: TestPerson[], parents: [string, string][]): FamilyInput<TestPerson, TestUnion> {
  return { ...input, people: [...input.people, ...people], parents: [...(input.parents ?? []), ...parents] };
}

/** A tree of the data in Greek, in a wrapper of the given width in px. */
function tree(focus: string, px = 1280, data: FamilyInput<TestPerson, TestUnion> = input): ReactNode {
  return (
    <div style={{ width: `${px}px` }}>
      <FamilyTree data={data} focus={focus} locale={el} href={(id) => `#/${id}`} />
    </div>
  );
}

/** Renders the tree and waits until it is drawn. */
async function drawn(focus: string, px?: number, data?: FamilyInput<TestPerson, TestUnion>) {
  const screen = render(tree(focus, px, data));
  await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
  return screen;
}

/** A caption's title and its meta line, as the screen shows them (one above the other). */
const caption = (element: Element | null | undefined) =>
  [text(element?.querySelector(".ft-union-title")?.firstChild), text(element?.querySelector(".ft-union-meta"))].join(
    " | ",
  );

/** The text of an element, with white space collapsed. */
const text = (element: Node | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();

describe("the descendants' captions", () => {
  it("name the other parent of children with no recorded marriage, with no ring", async () => {
    const screen = await drawn("yiannis");
    const first = screen.container.querySelector(".ft-union-caption");
    expect(text(first?.querySelector(".ft-union-title")?.firstChild)).toBe("Παιδιά με τη Σοφία");
    expect(first?.querySelector(".ft-union-dot")).not.toBeNull();
    expect(first?.querySelector(".ft-union-dot svg")).toBeNull();
  });

  it("give the wedding and the number of children of a marriage, with a ring", async () => {
    const screen = await drawn("manolis");
    const first = screen.container.querySelector(".ft-union-caption");
    expect(caption(first)).toBe("Παιδιά με την Ελένη | γάμος 1914 · 2 παιδιά");
    expect(first?.querySelector(".ft-union-dot svg")).not.toBeNull();
  });

  it("follow the order of the marriages", async () => {
    const screen = await drawn("antonis");
    const captions = [...screen.container.querySelectorAll(".ft-descendants > ul > li > .ft-union-caption")];
    expect(captions.map(caption)).toEqual([
      "Παιδιά με τη Φρόσω | γάμος 1912 · 1 παιδί",
      "Παιδιά με την Αργυρώ | γάμος 1920 · 1 παιδί",
    ]);
  });
});

describe("the descendants", () => {
  it("go down four generations, then end in a link with the number of those below", async () => {
    const data = extended([person("baby", "Ελπίδα", "female", 2010)], [["grandson", "baby"]]);
    const screen = await drawn("yiannis", 1280, data);
    const node = screen.container.querySelector('[data-person="grandson"]')?.closest("[data-depth]");
    expect(node?.getAttribute("data-depth")).toBe("4");
    expect(screen.container.querySelector('[data-person="baby"]')).toBeNull();
    const more = node?.closest("li")?.querySelector<HTMLAnchorElement>(".ft-more a");
    expect(more?.textContent).toBe("+ 1 απόγονος · δείτε");
    expect(more?.getAttribute("href")).toBe("#/grandson");
  });

  it("show eight children, then the rest after «show more»", async () => {
    const kids = Array.from({ length: 11 }, (_, i) => person(`kid${i}`, `Παιδί${i}`, "male", 1980 + i));
    const data = extended(
      kids,
      kids.map((kid): [string, string] => ["anna", kid.id]),
    );
    const screen = await drawn("anna", 1280, data);
    const chips = () => screen.container.querySelectorAll(".ft-kids [data-person^='kid']").length;
    expect(chips()).toBe(8);
    await userEvent.click(screen.getByRole("button", { name: "Εμφάνιση ακόμη 3" }));
    await expect.poll(chips).toBe(11);
    expect(screen.container.querySelector("[data-more]")).toBeNull();
  });

  it("branch as a tree at 1280px", async () => {
    const screen = await drawn("manolis", 1280);
    expect(screen.container.querySelector(".ft-descendants.ft-branching")).not.toBeNull();
  });

  it("are a list at 360px", async () => {
    const screen = await drawn("manolis", 360);
    expect(screen.container.querySelector(".ft-descendants")).not.toBeNull();
    expect(screen.container.querySelector(".ft-branching")).toBeNull();
  });

  it("list a child's spouses, marriages only, after the ring", async () => {
    const screen = await drawn("manolis");
    const line = screen.container
      .querySelector('[data-person="giorgis"]')
      ?.closest(".ft-node")
      ?.querySelector(".ft-spouse-line");
    expect(line?.querySelector("svg")).not.toBeNull();
    expect(text(line)).toBe("Σύζυγος: Μαρία Παπαδόπουλος");
    // Kostas has no spouse, and a co-parent with no marriage is no spouse.
    const none = screen.container.querySelector('[data-person="kostas"]')?.closest(".ft-node");
    expect(none?.querySelector(".ft-spouse-line")).toBeNull();
  });

  it("name the other parent when a child has children in two marriages", async () => {
    const screen = await drawn("yiannis");
    const subs = [...screen.container.querySelectorAll(".ft-sub-caption .ft-union-title")];
    expect(subs.map((s) => text(s))).toEqual(["Με τη Φρόσω", "Με την Αργυρώ"]);
    const node = screen.container.querySelector('[data-person="antonis"]')?.closest(".ft-node");
    expect(node?.querySelector(".ft-spouse-line")).toBeNull();
  });

  it("long co-parent names in branching sub-captions stay in their columns", async () => {
    // Antonis has children with two co-parents with long given names (words that cannot break), next to four siblings with
    // children, so that each sub-caption's column is narrow.
    const data: FamilyInput<TestPerson, TestUnion> = {
      people: [
        person("yiannis", "Γιάννης", "male", 1862),
        person("antonis", "Αντώνης", "male", 1888),
        person("aikaterinoula", "Αικατερινούλαπαναγιώτακωνσταντινιά", "female", 1895),
        person("konstantinia", "Κωνσταντινιάευφροσύνηελευθερία", "female", 1897),
        person("kid1", "Παύλος", "male", 1920),
        person("kid2", "Ευδοκία", "female", 1922),
        person("sib1", "Βασίλης", "male", 1890),
        person("sib2", "Κώστας", "male", 1892),
        person("nephew1", "Νίκος", "male", 1920),
        person("nephew2", "Θάνος", "male", 1922),
        person("sib3", "Στέλιος", "male", 1894),
        person("sib4", "Τάκης", "male", 1896),
        person("nephew3", "Άρης", "male", 1924),
        person("nephew4", "Μιχάλης", "male", 1926),
      ],
      parents: [
        ["yiannis", "antonis"],
        ["yiannis", "sib1"],
        ["yiannis", "sib2"],
        ["antonis", "kid1"],
        ["aikaterinoula", "kid1"],
        ["antonis", "kid2"],
        ["konstantinia", "kid2"],
        ["sib1", "nephew1"],
        ["sib2", "nephew2"],
        ["yiannis", "sib3"],
        ["yiannis", "sib4"],
        ["sib3", "nephew3"],
        ["sib4", "nephew4"],
      ],
    };
    const screen = await drawn("yiannis", 1280, data);
    expect(screen.container.querySelector(".ft-descendants.ft-branching")).not.toBeNull();
    const subs = [...screen.container.querySelectorAll<HTMLElement>(".ft-sub-caption")].filter((c) =>
      /Αικατερινούλα|Κωνσταντινιά/.test(c.textContent ?? ""),
    );
    expect(subs).toHaveLength(2);
    const [a, b] = subs.map((c) => c.getBoundingClientRect());
    expect(a.right).toBeLessThanOrEqual(b.left + 1);
    for (const c of subs) {
      const box = c.getBoundingClientRect();
      const item = c.closest("li.ft-item")?.getBoundingClientRect();
      expect(item).toBeDefined();
      expect(box.left).toBeGreaterThanOrEqual((item?.left ?? 0) - 1);
      expect(box.right).toBeLessThanOrEqual((item?.right ?? 0) + 1);
    }
  });
});

describe("the descendants with long names", () => {
  it("never scroll the tree sideways at 360px", async () => {
    const data = extended(
      [
        {
          ...person("long", "Αλεξανδροπουλοπαπαδοπουλος", "male", 1990),
          surname: "Παπαδοπουλοαλεξανδροπουλοκαραγιαννοπουλος",
        },
      ],
      [["anna", "long"]],
    );
    const screen = await drawn("anna", 360, data);
    expect(screen.container.querySelector('[data-person="long"]')).not.toBeNull();
    const element = screen.container.querySelector<HTMLElement>(".ft-tree");
    expect(element?.scrollWidth).toBeLessThanOrEqual(element?.clientWidth ?? 0);
  });

  it("never scroll the tree sideways with a long co-parent's name in a caption and a long spouse's name", async () => {
    const long = {
      ...person("long", "Αλεξανδροπουλοπαπαδοπουλος", "female", 1990),
      surname: "Παπαδοπουλοαλεξανδροπουλοκαραγιαννοπουλος",
    };
    const data: FamilyInput<TestPerson, TestUnion> = {
      ...extended(
        [long, person("kid", "Παιδί", "male", 2015)],
        [
          ["anna", "kid"],
          ["long", "kid"],
        ],
      ),
      unions: [...(input.unions ?? []), { a: "nikos", b: "long", married: 2012 }],
    };
    for (const focus of ["anna", "giorgis"]) {
      const screen = await drawn(focus, 360, data);
      const element = screen.container.querySelector<HTMLElement>(".ft-tree");
      expect(element?.scrollWidth).toBeLessThanOrEqual(element?.clientWidth ?? 0);
      screen.unmount();
    }
  });
});

describe("a tree with long names everywhere", () => {
  /** The test family and an older sister for Γιώργης, with every name, nickname and place one long word. */
  function longNamed(): FamilyInput<TestPerson, TestUnion> {
    const word = "αλεξανδροπουλοπαπαδοπουλος";
    return {
      people: [...input.people, person("theodora", "Θεοδώρα", "female", 1918)].map((someone) => ({
        ...someone,
        given: `${someone.given}${word}`,
        surname: `Παπαδοπουλο${word}`,
        nickname: `Μπαρμπα${word}`,
      })),
      parents: [...(input.parents ?? []), ["manolis", "theodora"], ["eleni", "theodora"]],
      unions: (input.unions ?? []).map((union) => ({ ...union, place: `Παπαδοπουλο${word}` })),
    };
  }

  // Γιώργης: ancestors, a sibling on each side, a spouse, captions and nicknames; Γιάννης: the
  // captions of a son's two marriages; Μανώλης: his descendants branch at 768px. All with the
  // app's facts in the card.
  const cases = [360, 768].flatMap((px) => ["giorgis", "yiannis", "manolis"].map((focus) => [px, focus] as const));
  it.each(cases)("never scrolls sideways at %ipx, around %s, even with no hyphenation", async (px, focus) => {
    // As in a browser with no hyphenation dictionary for the names' language (or names in an
    // English page): a long word breaks only where the styles let it.
    const style = document.createElement("style");
    style.textContent = ".ft-root * { hyphens: manual !important; }";
    document.head.append(style);
    onTestFinished(() => style.remove());
    const screen = render(
      // Arial and its metric-compatible Liberation Sans (on CI's Linux) wrap the names the same everywhere.
      <div style={{ width: `${px}px`, fontFamily: 'Arial, "Liberation Sans", sans-serif' }}>
        <FamilyTree
          data={longNamed()}
          focus={focus}
          locale={el}
          href={(id) => `#/${id}`}
          renderFocus={() => (
            <dl className="ft-facts">
              <div>
                <dt>Γέννηση</dt>
                <dd>Παπαδοπουλοαλεξανδροπουλοπαπαδοπουλος</dd>
              </div>
            </dl>
          )}
        />
      </div>,
    );
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const element = screen.container.querySelector<HTMLElement>(".ft-tree")!;
    await expect.poll(() => element.querySelectorAll("svg.ft-links path").length).toBeGreaterThan(0);
    expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
  });
});
