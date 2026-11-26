import { describe, expect, it } from "vitest";
import { createFamily, parentsInOrder, pickAncestors } from "./layout";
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

  it("is null for an unknown id", () => {
    expect(pickAncestors(family, "nobody", 40)).toBeNull();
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
