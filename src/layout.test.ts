import type { Person } from "@enikakis99/kinship";
import { describe, expect, it } from "vitest";
import {
  createFamily,
  descendantCount,
  descendantsFitAsTree,
  EMPTY_WEIGHT,
  leafCount,
  parentsInOrder,
  pickAncestors,
  siblingsOf,
  unionGroups,
} from "./layout";
import { family, person } from "./testing/fixtures";

describe("parentsInOrder", () => {
  it("puts parents of unknown sex after the father and the mother", () => {
    const f = createFamily({
      people: [
        { id: "c", sex: "male" },
        { id: "u", sex: "unknown" },
        { id: "m", sex: "female" },
      ],
      parents: [
        ["u", "c"],
        ["m", "c"],
      ],
    });
    expect(parentsInOrder(f, "c").map((p) => p.id)).toEqual(["m", "u"]);
  });
});

describe("parentsInOrder: unknown sex", () => {
  it("keeps kinship's order for parents of unknown sex: birth year, then as listed", () => {
    const f = createFamily({
      people: [
        { id: "c", sex: "male" },
        { id: "u1", sex: "unknown" },
        { id: "u2", sex: "unknown", born: 1890 } as Person,
        { id: "u3", sex: "unknown" },
      ],
      parents: [
        ["u3", "c"],
        ["u1", "c"],
        ["u2", "c"],
      ],
    });
    expect(parentsInOrder(f, "c").map((p) => p.id)).toEqual(["u2", "u1", "u3"]);
  });
});

describe("pickAncestors", () => {
  it("draws as many generations as fit the width", () => {
    expect(pickAncestors(family, "nikos", 60)?.top).toBe(3);
    // A phone: the top row shrinks to given names, but the generations still fit.
    const phone = pickAncestors(family, "nikos", 20)!;
    expect(phone.top).toBe(3);
    expect(phone.modes[3].mode).toBe("mini");
    expect(phone.modes[1].mode).toBe("full");
  });

  it("goes up to the oldest known ancestor when the generations fit", () => {
    // A line of fathers, eight generations up from g0.
    const fathers = createFamily({
      people: Array.from({ length: 9 }, (_, i) => person(`g${i}`, `Γ${i}`, "male", 1950 - 30 * i)),
      parents: Array.from({ length: 8 }, (_, i): [string, string] => [`g${i + 1}`, `g${i}`]),
    });
    expect(pickAncestors(fathers, "g0", 20)!.top).toBe(8);
    // Branches that widen still stop where they no longer fit.
    expect(pickAncestors(family, "nikos", 10)!.top).toBe(2);
  });

  it("drops the top generation when even given names would not fit", () => {
    expect(pickAncestors(family, "nikos", 10)!.top).toBe(2);
  });

  it("puts the father first and leaves out unknown branches", () => {
    const root = pickAncestors(family, "giorgis", 40)!.root;
    expect(root.persons.map((p) => p.id)).toEqual(["manolis", "eleni"]);
    // Maria's parents are unknown, so Nikos's pedigree has no couple above her.
    expect(pickAncestors(family, "nikos", 40)!.root.ups[1]).toBeNull();
  });

  it("is null without known parents", () => {
    expect(pickAncestors(family, "yiannis", 40)).toBeNull();
  });

  it("refuses a width that is not finite", () => {
    expect(() => pickAncestors(family, "nikos", Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => pickAncestors(family, "nikos", Number.NaN)).toThrow(RangeError);
  });

  it("ends a cycle above the person that does not pass through them", () => {
    const f = createFamily({
      people: ["g1", "g2", "g3", "f", "p"].map((id) => ({ id, sex: "male" as const })),
      parents: [
        ["g1", "g2"],
        ["g2", "g3"],
        ["g3", "g1"],
        ["g1", "f"],
        ["f", "p"],
      ],
    });
    const pedigree = pickAncestors(f, "p", 60)!;
    const lines: string[][] = [];
    const walk = (couple: NonNullable<typeof pedigree>["root"] | null, line: string[]) => {
      if (!couple) return lines.push(line);
      for (const [i, parent] of couple.persons.entries()) walk(couple.ups[i]!, [...line, parent.id]);
    };
    walk(pedigree.root, []);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(new Set(line).size).toBe(line.length);
  });

  it("stops at a person who is their own ancestor", () => {
    const f = createFamily({
      people: [
        { id: "a", sex: "male" },
        { id: "b", sex: "male" },
      ],
      parents: [
        ["b", "a"],
        ["a", "b"],
      ],
    });
    const pedigree = pickAncestors(f, "a", 40)!;
    expect(pedigree.top).toBe(1);
    expect(pedigree.root.persons.map((p) => p.id)).toEqual(["b"]);
    expect(pedigree.root.ups).toEqual([null]);
  });

  it("stays fast when the same ancestors appear many times", () => {
    // Generation g: m{g} and f{g}, both children of m{g+1} and f{g+1}; 40 generations.
    const people = Array.from({ length: 41 }, (_, g) => [
      { id: `m${g}`, sex: "male" as const },
      { id: `f${g}`, sex: "female" as const },
    ]).flat();
    const parents = Array.from({ length: 40 }, (_, g) =>
      [`m${g}`, `f${g}`].flatMap((child) => [[`m${g + 1}`, child] as const, [`f${g + 1}`, child] as const]),
    ).flat();
    const f = createFamily({ people, parents });
    // 60 rem: generations of 1, 2, 4, 8 couples fit (8 couples get 7.5 rem ≥ 4.75); 16 would not.
    expect(pickAncestors(f, "m0", 60)!.top).toBe(4);
    // The threshold: 8 couples at exactly 4.75 rem each still fit, a hair narrower they do not.
    expect(pickAncestors(f, "m0", 38)!.top).toBe(4);
    expect(pickAncestors(f, "m0", 37.9)!.top).toBe(3);
  });
});

describe("siblingsOf", () => {
  it("splits brothers and sisters into older and younger", () => {
    const { older, younger, unknown } = siblingsOf(family, "kostas");
    expect(older.map((s) => s.person.id)).toEqual(["giorgis"]);
    expect(younger).toEqual([]);
    expect(unknown).toEqual([]);
  });

  it("does not call a sibling younger or older when a birth year is missing", () => {
    const f = createFamily({
      people: [
        person("mother", "Μαρία", "female"),
        person("me", "Γιώργης", "male", 1930),
        person("elder", "Ελένη", "female", 1925),
        person("nodate", "Νίκος", "male"),
      ],
      parents: [
        ["mother", "me"],
        ["mother", "elder"],
        ["mother", "nodate"],
      ],
    });
    const ids = (list: { person: { id: string } }[]) => list.map((s) => s.person.id);
    const mine = siblingsOf(f, "me");
    expect([ids(mine.older), ids(mine.younger), ids(mine.unknown)]).toEqual([["elder"], [], ["nodate"]]);
    // Without the person's own year, nobody's order is known.
    const theirs = siblingsOf(f, "nodate");
    expect([ids(theirs.older), ids(theirs.younger), ids(theirs.unknown)]).toEqual([[], [], ["elder", "me"]]);
  });

  it("marks half-siblings", () => {
    const { younger, unknown } = siblingsOf(family, "vasilis");
    expect([...younger, ...unknown]).toEqual([{ person: family.byId.get("chrysa"), half: true }]);
  });

  it("does not mark a half-sibling when either one's other parent is unknown", () => {
    // Eleni's mother is not recorded: she may be Maria's mother too, so neither page says «half».
    const f = createFamily({
      people: [
        person("father", "Γιάννης", "male"),
        person("mother", "Σοφία", "female"),
        person("eleni", "Ελένη", "female"),
        person("maria", "Μαρία", "female"),
      ],
      parents: [
        ["father", "eleni"],
        ["father", "maria"],
        ["mother", "maria"],
      ],
    });
    expect(siblingsOf(f, "eleni").unknown).toEqual([{ person: f.byId.get("maria"), half: false }]);
    expect(siblingsOf(f, "maria").unknown).toEqual([{ person: f.byId.get("eleni"), half: false }]);
  });
});

describe("unionGroups", () => {
  it("groups children by marriage, in marriage order", () => {
    const groups = unionGroups(family, "antonis");
    expect(groups.map((g) => [g.other?.id, g.children.map((c) => c.id)])).toEqual([
      ["froso", ["vasilis"]],
      ["argyro", ["chrysa"]],
    ]);
  });

  it("puts children of an unknown other parent last", () => {
    const groups = unionGroups(family, "nikos");
    expect(groups).toEqual([{ union: null, other: null, children: [family.byId.get("grandson")] }]);
  });
});

describe("unionGroups: co-parents with no recorded marriage", () => {
  it("groups the children of an unmarried couple by the co-parent", () => {
    const groups = unionGroups(family, "yiannis");
    expect(groups).toEqual([
      {
        union: null,
        other: family.byId.get("sofia"),
        children: [family.byId.get("antonis"), family.byId.get("manolis")],
      },
    ]);
  });

  it("orders a marriage, then co-parents by their first child, then children of no known other parent", () => {
    // Νίκος Παπαδόπουλος (p) is married to Μαρία (w); Κατερίνα (y) and Ελένη (x) are not.
    const f = createFamily({
      people: ["p", "w", "x", "y", "c1", "c2", "c3", "c4", "c5"].map((id) => ({
        id,
        sex: "unknown" as const,
        name: `${id} Παπαδόπουλος`,
      })),
      parents: [
        ["p", "c1"],
        ["y", "c1"],
        ["p", "c2"],
        ["x", "c2"],
        ["p", "c3"],
        ["p", "c4"],
        ["w", "c4"],
        ["p", "c5"],
        ["y", "c5"],
      ],
      unions: [{ a: "p", b: "w" }],
    });
    const groups = unionGroups(f, "p");
    expect(groups.map((g) => [g.union !== null, g.other?.id ?? null, g.children.map((c) => c.id)])).toEqual([
      [true, "w", ["c4"]],
      [false, "y", ["c1", "c5"]],
      [false, "x", ["c2"]],
      [false, null, ["c3"]],
    ]);
  });
});

describe("EMPTY_WEIGHT", () => {
  it("is half a couple", () => {
    expect(EMPTY_WEIGHT).toBe(0.5);
  });
});

describe("unknown ids", () => {
  it("give nothing", () => {
    expect(pickAncestors(family, "nobody", 40)).toBeNull();
    expect(siblingsOf(family, "nobody")).toEqual({ older: [], younger: [], unknown: [] });
    expect(unionGroups(family, "nobody")).toEqual([]);
    expect(descendantCount(family, "nobody")).toBe(0);
  });
});

describe("descendants", () => {
  it("counts every descendant and the leaves of a branch", () => {
    expect(descendantCount(family, "giorgis")).toBe(3);
    expect(leafCount(family, "giorgis", 1)).toBe(2);
  });

  it("is a branching tree only when wide enough", () => {
    const groups = unionGroups(family, "giorgis").filter((g) => g.children.length);
    expect(descendantsFitAsTree(family, groups, 60)).toBe(true);
    expect(descendantsFitAsTree(family, groups, 24)).toBe(false);
  });

  it("counts descendants once and ends on a cycle", () => {
    const f = createFamily({
      people: [
        { id: "a", sex: "male" },
        { id: "b", sex: "male" },
      ],
      parents: [
        ["a", "b"],
        ["b", "a"],
      ],
    });
    expect(descendantCount(f, "a")).toBe(2);
    expect(leafCount(f, "a", 1)).toBe(1);
  });
});
