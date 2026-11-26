import { type Person, relate } from "@enikakis99/kinship";
import { describe, expect, it } from "vitest";
import { createFamily, type Family, type FamilyInput, type FamilyOptions } from "./family";
import { siblingsOf } from "./layout";

type P = Person & { born?: number; yob?: number };

const person = (id: string, sex: Person["sex"], born?: number): P => ({ id, sex, born });

// Nikos and Ana have Petros (1940), Maria (1945) and Lefteris (unknown); Ana also has Kostas
// (unknown, listed before Lefteris) alone; Nikos and Zoi have Eleni (1950). Giorgos is Petros's child.
const people: P[] = [
  person("nikos", "male", 1910),
  person("ana", "female", 1915),
  person("zoi", "female", 1920),
  person("eleni", "female", 1950),
  person("kostas", "male"),
  person("maria", "female", 1945),
  person("petros", "male", 1940),
  person("lefteris", "male"),
  person("giorgos", "male", 1970),
];
const parents: [string, string][] = [
  ["nikos", "petros"],
  ["ana", "petros"],
  ["nikos", "maria"],
  ["ana", "maria"],
  ["nikos", "lefteris"],
  ["ana", "lefteris"],
  ["ana", "kostas"],
  ["nikos", "eleni"],
  ["zoi", "eleni"],
  ["petros", "giorgos"],
];

const ids = (list: readonly P[]) => list.map((p) => p.id);

describe("createFamily: lookups from kinship's tree", () => {
  const family = createFamily({ people, parents });

  it("gives parents and children ordered by birth year, unknown last", () => {
    expect(ids(family.parents("maria"))).toEqual(["nikos", "ana"]);
    expect(ids(family.children("nikos"))).toEqual(["petros", "maria", "eleni", "lefteris"]);
    expect(family.parents("nobody")).toEqual([]);
    expect(family.children("nobody")).toEqual([]);
  });

  it("exposes kinship's tree and its people", () => {
    expect(relate(family.tree, "giorgos", "maria")!.main.kind).toBe("uncle");
    expect(family.byId.get("zoi")).toBe(people[2]);
    expect(family.byId).toBe(family.tree.byId);
  });

  it("tells half-siblings only when both have two recorded parents sharing one", () => {
    expect(family.areHalfSiblings("maria", "eleni")).toBe(true);
    expect(family.areHalfSiblings("maria", "petros")).toBe(false);
    expect(family.areHalfSiblings("maria", "kostas")).toBe(false);
  });
});

describe("createFamily: siblings", () => {
  const family = createFamily({ people, parents });

  it("lists full and half siblings, oldest first then in input order, without the person, once each", () => {
    // petros shares both parents with maria and still comes once; kostas precedes lefteris in input.
    expect(ids(family.siblings("maria"))).toEqual(["petros", "eleni", "kostas", "lefteris"]);
    expect(ids(family.siblings("eleni"))).toEqual(["petros", "maria", "lefteris"]);
  });

  it("is empty for someone without siblings and for an unknown id", () => {
    expect(family.siblings("giorgos")).toEqual([]);
    expect(family.siblings("nikos")).toEqual([]);
    expect(family.siblings("nobody")).toEqual([]);
  });

  it("passes the name option to kinship's tree", () => {
    const named = createFamily<P & { given: string }>(
      { people: [{ ...person("a", "male"), given: "Nikos" }] },
      { name: (p) => p.given },
    );
    expect(named.tree.name(named.byId.get("a")!)).toBe("Nikos");
  });

  it("lets a custom born accessor win over a born field", () => {
    const f = createFamily<P>(
      {
        people: [
          { ...person("a", "male", 1900), yob: 1950 },
          { ...person("b", "male", 1940), yob: 1920 },
          person("p", "female"),
        ],
        parents: [
          ["p", "a"],
          ["p", "b"],
        ],
      },
      { born: (x) => x.yob },
    );
    expect(f.born(f.byId.get("a")!)).toBe(1950);
    expect(ids(f.children("p"))).toEqual(["b", "a"]);
  });

  it("orders by a custom born accessor", () => {
    const byYob = createFamily<P>(
      {
        people: [
          person("a", "male"),
          { ...person("b", "male"), yob: 1900 },
          { ...person("c", "male"), yob: 1890 },
          person("p", "female"),
        ],
        parents: [
          ["p", "a"],
          ["p", "b"],
          ["p", "c"],
        ],
      },
      { born: (x) => x.yob },
    );
    expect(ids(byYob.siblings("a"))).toEqual(["c", "b"]);
    expect(byYob.born(byYob.byId.get("b")!)).toBe(1900);
  });
});

describe("createFamily: spouses", () => {
  type U = { a: string; b: string; married?: number; year?: number };
  const cast: P[] = ["x", "p1", "p2", "p3", "p4"].map((id) => person(id, id === "x" ? "male" : "female"));

  it("lists each union once, by marriage year then input order, with the union object as given", () => {
    const unions: U[] = [
      { a: "x", b: "p3" },
      { a: "x", b: "p2", married: 1920 },
      { a: "p4", b: "x" },
      { a: "x", b: "nobody", married: 1900 },
      { a: "x", b: "x", married: 1901 },
      { a: "p1", b: "x", married: 1912 },
      { a: "x", b: "p1", married: 1902 },
    ];
    const family = createFamily<P, U>({ people: cast, unions });
    const list = family.spouses("x");
    expect(list.map((s) => s.person.id)).toEqual(["p1", "p2", "p3", "p4"]);
    expect(list[0]!.union).toBe(unions[5]);
    expect(list[1]!.union).toBe(unions[1]);
    expect(list[3]!.union).toBe(unions[2]);
    expect(family.spouses("p1").map((s) => s.person.id)).toEqual(["x"]);
    expect(family.spouses("nobody")).toEqual([]);
  });

  it("uses a custom married accessor for the order", () => {
    const unions: U[] = [
      { a: "x", b: "p1", year: 1950 },
      { a: "x", b: "p2", year: 1930 },
    ];
    const family = createFamily<P, U>({ people: cast, unions }, { married: (u) => u.year });
    expect(family.spouses("x").map((s) => s.person.id)).toEqual(["p2", "p1"]);
  });
});

describe("createFamily: born", () => {
  it("reads the born field by default and ignores a non-number", () => {
    const family = createFamily({ people: [person("a", "male", 1900), { id: "b", sex: "male", born: "x" } as never] });
    expect(family.born(family.byId.get("a")!)).toBe(1900);
    expect(family.born(family.byId.get("b")!)).toBeUndefined();
  });
});

describe("createFamily: finite years only", () => {
  const kids = (self: P): P[] => [self, person("x", "male", 1900), person("y", "male"), person("p", "female")];
  const links: [string, string][] = [
    ["p", "a"],
    ["p", "x"],
    ["p", "y"],
  ];
  const lists = (family: ReturnType<typeof createFamily<P>>) => {
    const { older, younger, unknown } = siblingsOf(family, "a");
    return [older, younger, unknown].map((list) => list.map((s) => s.person.id));
  };

  it("treats a NaN or infinite born field as unknown", () => {
    const family = createFamily<P>({
      people: [person("a", "male", Number.NaN), person("b", "male", Number.POSITIVE_INFINITY)],
    });
    expect(family.born(family.byId.get("a")!)).toBeUndefined();
    expect(family.born(family.byId.get("b")!)).toBeUndefined();
  });

  it("treats a NaN from a custom born accessor as unknown", () => {
    const family = createFamily<P>(
      { people: kids({ ...person("a", "male"), yob: 1950 }), parents: links },
      { born: (x) => (x.id === "x" ? new Date("x").getFullYear() : x.born) },
    );
    expect(family.born(family.byId.get("x")!)).toBeUndefined();
    expect(lists(family)).toEqual([[], [], ["x", "y"]]);
  });

  it("keeps every sibling, under unknown, when the person's own year is NaN", () => {
    const family = createFamily<P>({ people: kids(person("a", "male", Number.NaN)), parents: links });
    expect(lists(family)).toEqual([[], [], ["x", "y"]]);
  });

  it("sorts a NaN marriage year with the unknown ones, after known years, in input order", () => {
    type U = { a: string; b: string; married?: number };
    const cast = ["x", "p1", "p2", "p3"].map((id) => person(id, id === "x" ? "male" : "female"));
    const family = createFamily<P, U>({
      people: cast,
      unions: [
        { a: "x", b: "p1", married: Number.NaN },
        { a: "x", b: "p2", married: 1930 },
        { a: "x", b: "p3" },
      ],
    });
    expect(family.spouses("x").map((s) => s.person.id)).toEqual(["p2", "p1", "p3"]);
  });
});

describe("createFamily: duplicate ids", () => {
  it("orders siblings and children alike, by kinship's last occurrence of the id", () => {
    const family = createFamily<P>({
      people: [
        person("a", "male"),
        person("b", "male"),
        person("p", "female"),
        person("c", "male"),
        person("a", "male"),
      ],
      parents: [
        ["p", "a"],
        ["p", "b"],
        ["p", "c"],
      ],
    });
    const order = ids(family.children("p"));
    expect(ids(family.siblings("a"))).toEqual(order.filter((id) => id !== "a"));
    expect(ids(family.siblings("b"))).toEqual(order.filter((id) => id !== "b"));
  });
});

describe("createFamily: types", () => {
  it("defaults the union type, and exposes the wrapped married accessor", () => {
    type Q = { id: string; sex: "male" };
    const input: FamilyInput<Q> = { people: [{ id: "a", sex: "male" }] };
    const options: FamilyOptions<Q> = {};
    const f: Family<Q> = createFamily(input, options);
    expect(f.married({ a: "a", b: "b", married: 1900 } as { a: string; b: string })).toBe(1900);
    expect(f.married({ a: "a", b: "b", married: Number.NaN } as { a: string; b: string })).toBeUndefined();
  });
});
