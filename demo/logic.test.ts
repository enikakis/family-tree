import { describe, expect, it } from "vitest";
import {
  capitalise,
  parseHash,
  pickerLabels,
  preferredLanguage,
  readTheme,
  resolvePerson,
  serialiseHash,
} from "./logic";

describe("the URL hash", () => {
  it("reads the person, the person to compare with and the language", () => {
    expect(parseHash("#person=I14&compare=I37&lang=el")).toEqual({ person: "I14", compare: "I37", lang: "el" });
    expect(parseHash("person=I14&compare=I37&lang=en")).toEqual({ person: "I14", compare: "I37", lang: "en" });
  });

  it("gives null for what is missing, empty or not a language on offer", () => {
    expect(parseHash("")).toEqual({ person: null, compare: null, lang: null });
    expect(parseHash("#")).toEqual({ person: null, compare: null, lang: null });
    expect(parseHash("#person=&compare=%20&lang=fr")).toEqual({ person: null, compare: null, lang: null });
    expect(parseHash("#compare=I37")).toEqual({ person: null, compare: "I37", lang: null });
  });

  it("writes what it reads, escaping ids", () => {
    expect(serialiseHash({ person: "I14", compare: "I37", lang: "el" })).toBe("#person=I14&compare=I37&lang=el");
    const state = { person: "a b&c", compare: "Ι2", lang: "en" } as const;
    expect(parseHash(serialiseHash(state))).toEqual(state);
  });

  it("writes the keys in one order, whatever order it read them in", () => {
    expect(serialiseHash(parseHash("#lang=el&compare=I37&person=I14"))).toBe("#person=I14&compare=I37&lang=el");
  });

  it("leaves out what is null", () => {
    expect(serialiseHash({ person: "I5", compare: null, lang: null })).toBe("#person=I5");
    expect(serialiseHash({ person: null, compare: null, lang: "el" })).toBe("#lang=el");
    expect(serialiseHash({ person: null, compare: null, lang: null })).toBe("");
  });
});

describe("the default language", () => {
  it("is the first of the visitor's languages on offer, else English", () => {
    expect(preferredLanguage(["el-GR"])).toBe("el");
    expect(preferredLanguage(["fr", "en-US"])).toBe("en");
    expect(preferredLanguage(["EL"])).toBe("el");
    expect(preferredLanguage(["de", "it"])).toBe("en");
    expect(preferredLanguage([])).toBe("en");
  });
});

describe("the stored theme", () => {
  it("is what was stored, or the system's when nothing or something unknown was", () => {
    expect(readTheme("light")).toBe("light");
    expect(readTheme("dark")).toBe("dark");
    expect(readTheme("system")).toBe("system");
    expect(readTheme(null)).toBe("system");
    expect(readTheme("sepia")).toBe("system");
  });
});

describe("display forms", () => {
  it("capitalises the first letter only", () => {
    expect(capitalise("θείος (από γάμο)", "el")).toBe("Θείος (από γάμο)");
    expect(capitalise("first cousin once removed", "en")).toBe("First cousin once removed");
    expect(capitalise("", "en")).toBe("");
  });
});

describe("the person pickers", () => {
  const people = [
    { id: "I1", name: "Άννα Παπαδοπούλου", born: 1950 },
    { id: "I2", name: "Άννα Παπαδοπούλου", born: 1950 },
    { id: "I3", name: "Άννα Παπαδοπούλου", born: 1980 },
    { id: "I4", name: "Κώστας Παπαδόπουλος" },
  ];

  it("labels each person by name and birth year, adding the id only when needed", () => {
    expect([...pickerLabels(people).values()]).toEqual([
      "Άννα Παπαδοπούλου (1950) [I1]",
      "Άννα Παπαδοπούλου (1950) [I2]",
      "Άννα Παπαδοπούλου (1980)",
      "Κώστας Παπαδόπουλος",
    ]);
  });

  describe("resolving what is typed", () => {
    const names = new Map(people.map((person) => [person.id, person.name]));
    const labels = pickerLabels(people);

    it("finds a person by label, or by a label or name typed loosely", () => {
      expect(resolvePerson("Άννα Παπαδοπούλου (1950) [I2]", labels, names)).toBe("I2");
      expect(resolvePerson("  άννα παπαδοπούλου (1980) ", labels, names)).toBe("I3");
      expect(resolvePerson("κώστας  ΠΑΠΑΔΌΠΟΥΛΟΣ", labels, names)).toBe("I4");
    });

    it("finds no one for an unknown or ambiguous text", () => {
      expect(resolvePerson("Άννα Παπαδοπούλου", labels, names)).toBeNull();
      expect(resolvePerson("Μαρία", labels, names)).toBeNull();
      expect(resolvePerson("  ", labels, names)).toBeNull();
    });
  });
});
