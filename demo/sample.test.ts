import { createTree, validateTree } from "@enikakis99/kinship";
import { fromGedcom } from "@enikakis99/kinship/gedcom";
import { describe, expect, it } from "vitest";
import sampleEn from "./family.en.ged?raw";
import sample from "./family.ged?raw";

const input = fromGedcom(sample);
const inputEn = fromGedcom(sampleEn);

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

describe("the sample family in Latin letters", () => {
  it("has the same 42 people in Latin letters", () => {
    expect(inputEn.people.map((person) => person.id)).toEqual(input.people.map((person) => person.id));
    for (const person of inputEn.people) {
      expect(person.given).toMatch(/^[\p{Script=Latin} -]+$/u);
      expect(person.surname).toMatch(/^[\p{Script=Latin} -]+$/u);
    }
    expect(createTree(inputEn).name(inputEn.people[13]!)).toBe("Dimos Karydas");
    expect(validateTree(inputEn).issues).toEqual([]);
  });

  it("agrees with the Greek file in everything but spellings", () => {
    const people = (from: typeof input) =>
      from.people.map(({ id, sex, born, died, birthPlace, deathPlace }) => ({
        id,
        sex,
        born,
        died,
        birthPlace: birthPlace !== undefined,
        deathPlace: deathPlace !== undefined,
      }));
    const unions = (from: typeof input) =>
      from.unions.map(({ a, b, married, place }) => ({ a, b, married, place: place !== undefined }));
    expect(people(inputEn)).toEqual(people(input));
    expect(inputEn.parents).toEqual(input.parents);
    expect(unions(inputEn)).toEqual(unions(input));
  });

  it("spells every place in Latin letters, real places by their English names", () => {
    const places = new Set([
      ...inputEn.people.flatMap((person) => [person.birthPlace, person.deathPlace]),
      ...inputEn.unions.map((union) => union.place),
    ]);
    places.delete(undefined);
    expect([...places].sort()).toEqual([
      "Athens",
      "Chania",
      "Karydousa",
      "Larissa",
      "Lefkochori",
      "Nafplio",
      "Patras",
      "Piraeus",
      "Thessaloniki",
      "Volos",
    ]);
  });
});
