import type { Person } from "@enikakis99/kinship";
import { describe, expect, it } from "vitest";
import { createDisplay } from "./display";
import type { UnionRecord } from "./family";
import { el } from "./locales/el";

const display = createDisplay(el);
const person = (fields: Record<string, unknown>): Person => ({ id: "p1", ...fields }) as Person;
const union = (fields: Record<string, unknown>): UnionRecord => ({ a: "a", b: "b", ...fields });

const DASH = "⁠–⁠";
const NBSP = " ";

describe("names", () => {
  it("reads the name field, then given and surname, then the id", () => {
    expect(display.name(person({ name: "Νίκος Παπαδόπουλος", given: "Ν", surname: "Π" }))).toBe("Νίκος Παπαδόπουλος");
    expect(display.name(person({ given: "Νίκος", surname: "Παπαδόπουλος" }))).toBe("Νίκος Παπαδόπουλος");
    expect(display.name(person({ given: "Νίκος" }))).toBe("Νίκος");
    expect(display.name(person({ name: "", given: "", surname: "" }))).toBe("p1");
    expect(display.name(person({}))).toBe("p1");
  });

  it("ignores fields that are not strings", () => {
    expect(display.name(person({ name: 5, given: null }))).toBe("p1");
  });

  it("counts a name of spaces as missing, so a link never reads blank", () => {
    expect(display.name(person({ name: "  ", given: " ", surname: "\t" }))).toBe("p1");
    expect(display.name(person({ name: " ", given: "Νίκος", surname: "  " }))).toBe("Νίκος");
    expect(display.given(person({ given: "  ", name: "Νίκος Παπαδόπουλος" }))).toBe("Νίκος Παπαδόπουλος");
    expect(display.surname(person({ surname: "  " }))).toBe("");
    expect(display.initials(person({ given: " ", surname: " " }))).toBe("P");
    const own = createDisplay<Person, UnionRecord>(el, { name: () => " ", given: () => "  " });
    expect(own.name(person({ given: "Νίκος" }))).toBe("p1");
  });

  it("trims the spaces around names", () => {
    expect(display.name(person({ given: " Νίκος ", surname: "Παπαδόπουλος " }))).toBe("Νίκος Παπαδόπουλος");
    expect(display.nickname(person({ nickname: "  " }))).toBeUndefined();
  });

  it("gives the given name, falling back to the full name", () => {
    expect(display.given(person({ given: "Νίκος", surname: "Παπαδόπουλος" }))).toBe("Νίκος");
    expect(display.given(person({ name: "Νίκος Παπαδόπουλος" }))).toBe("Νίκος Παπαδόπουλος");
  });

  it("gives the surname, or an empty string", () => {
    expect(display.surname(person({ surname: "Παπαδόπουλος" }))).toBe("Παπαδόπουλος");
    expect(display.surname(person({}))).toBe("");
  });

  it("uses accessors instead of the fields", () => {
    const own = createDisplay<Person & { full: string }, UnionRecord>(el, { name: (p) => p.full });
    expect(own.name({ id: "x", sex: "female", full: "Μαρία Παπαδοπούλου" })).toBe("Μαρία Παπαδοπούλου");
  });

  it("quotes the nickname through the locale", () => {
    expect(display.nickname(person({ nickname: "Μπάρμπας" }))).toBe("«Μπάρμπας»");
    expect(display.nickname(person({ nickname: "" }))).toBeUndefined();
    expect(display.nickname(person({}))).toBeUndefined();
  });

  it("gives the birth surname only when it differs from the surname", () => {
    expect(display.nee(person({ surname: "Παπαδοπούλου", birthSurname: "Καρύδα" }))).toBe("το γένος Καρύδα");
    expect(display.nee(person({ surname: "Καρύδα", birthSurname: "Καρύδα" }))).toBeUndefined();
    expect(display.nee(person({ surname: "Καρύδα" }))).toBeUndefined();
  });
});

describe("initials", () => {
  it("takes the first letters of given and surname, upper case", () => {
    expect(display.initials(person({ given: "νίκος", surname: "Παπαδόπουλος" }))).toBe("ΝΠ");
  });

  it("takes the first two words of the name otherwise", () => {
    expect(display.initials(person({ name: "Νίκος Παπαδόπουλος Δεύτερος" }))).toBe("ΝΠ");
    expect(display.initials(person({ name: "Νίκος" }))).toBe("Ν");
  });

  it("uses the id for a person with no name", () => {
    expect(display.initials(person({}))).toBe("P");
  });
});

describe("years", () => {
  it("shows both years with word joiners around the en dash", () => {
    expect(display.years(person({ born: 1890, died: 1962 }))).toBe(`1890${DASH}1962`);
  });

  it("shows a birth year alone, open-ended, or after «γ.» when living", () => {
    expect(display.years(person({ born: 1952, living: true }))).toBe(`γ.${NBSP}1952`);
    expect(display.years(person({ born: 1925 }))).toBe(`1925${DASH}`);
  });

  it("shows a death year alone after «π.»", () => {
    expect(display.years(person({ died: 1944 }))).toBe(`π.${NBSP}1944`);
  });

  it("is empty with no year", () => {
    expect(display.years(person({}))).toBe("");
    expect(display.years(person({ born: Number.NaN, died: "1900", living: true }))).toBe("");
  });

  it("is replaced by a years accessor", () => {
    const own = createDisplay<Person, UnionRecord>(el, { years: () => "περ. 1900" });
    expect(own.years(person({ born: 1890 }))).toBe("περ. 1900");
  });

  it("reads living only when it is true", () => {
    expect(display.living(person({ living: true }))).toBe(true);
    expect(display.living(person({ living: "yes" }))).toBe(false);
    expect(display.living(person({}))).toBe(false);
  });

  it("gives the birth year to the family, finite numbers only", () => {
    expect(display.born(person({ born: 1890 }))).toBe(1890);
    expect(display.born(person({ born: Number.POSITIVE_INFINITY }))).toBeUndefined();
    expect(display.born(person({ born: "1890" }))).toBeUndefined();
  });
});

describe("photo", () => {
  it("is the photo field when it is not empty", () => {
    expect(display.photo(person({ photo: "/a.jpg" }))).toBe("/a.jpg");
    expect(display.photo(person({ photo: "" }))).toBeUndefined();
  });
});

describe("weddings", () => {
  it("joins year and place", () => {
    expect(display.wedding(union({ married: 1952, place: "Πάτρα" }))).toBe("1952, Πάτρα");
    expect(display.wedding(union({ married: 1952 }))).toBe("1952");
    expect(display.wedding(union({ place: "Πάτρα" }))).toBe("Πάτρα");
    expect(display.wedding(union({}))).toBe("");
  });

  it("gives the marriage year to the family", () => {
    expect(display.married(union({ married: 1952 }))).toBe(1952);
    expect(display.married(union({ married: "1952" }))).toBeUndefined();
  });

  it("is replaced by a wedding accessor", () => {
    const own = createDisplay<Person, UnionRecord>(el, undefined, { wedding: () => "Πάσχα 1952" });
    expect(own.wedding(union({ married: 1950 }))).toBe("Πάσχα 1952");
  });
});
