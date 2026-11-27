import { createTree, validateTree } from "@enikakis99/kinship";
import { fromGedcom } from "@enikakis99/kinship/gedcom";
import { describe, expect, it } from "vitest";
import sample from "./family.ged?raw";

const input = fromGedcom(sample);

describe("the sample family", () => {
  it("has the 42 people of kinship's demo, in Greek letters", () => {
    expect(input.people.map((person) => person.id)).toEqual(Array.from({ length: 42 }, (_, i) => `I${i + 1}`));
    for (const person of input.people) {
      expect(person.given).toMatch(/^[\p{Script=Greek} -]+$/u);
      expect(person.surname).toMatch(/^[\p{Script=Greek} -]+$/u);
    }
    expect(createTree(input).name(input.people[4]!)).toBe("Βασίλης Καρύδας");
    expect(input.unions).toHaveLength(17);
    expect(input.parents).toHaveLength(50);
    expect(validateTree(input).issues).toEqual([]);
  });

  it("gives every marriage a year and a place, everyone a birth place", () => {
    for (const union of input.unions) {
      expect(union.married).toBeTypeOf("number");
      expect(union.place).toBeTruthy();
    }
    for (const person of input.people) {
      expect(person.born).toBeTypeOf("number");
      expect(person.birthPlace).toBeTruthy();
    }
  });

  it("has consistent deaths", () => {
    const { people, parents, unions } = input;
    const byId = new Map(people.map((person) => [person.id, person]));
    for (const person of people) {
      if (person.born! < 1925) expect(person.died, person.id).toBeDefined();
      if (person.died === undefined) continue;
      expect(person.died).toBeGreaterThanOrEqual(person.born!);
      expect(person.died).toBeLessThanOrEqual(2026);
      expect(person.died - person.born!).toBeLessThanOrEqual(100);
      const births = parents.filter(([parent]) => parent === person.id).map(([, child]) => byId.get(child)!.born!);
      if (births.length > 0) expect(person.died, person.id).toBeGreaterThanOrEqual(Math.max(...births) - 1);
    }
    const f4 = unions.find((union) => union.a === "I5" && union.b === "I10")!;
    expect(f4.married).toBe(1945);
    expect(byId.get("I8")!.died).toBe(1944);
  });
});
