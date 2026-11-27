import { el } from "@enikakis99/kinship/locales/el";
import { en } from "@enikakis99/kinship/locales/en";
import { describe, expect, it } from "vitest";
import { factLine, loadFamily, relationView } from "./family";
import sample from "./family.ged?raw";

const family = loadFamily(sample, null)!;

/** Three generations of one family, the middle one third in file order. */
const threeGenerations = [
  "0 @I1@ INDI",
  "1 NAME Νίκος /Παπαδόπουλος/",
  "0 @I2@ INDI",
  "1 NAME Γιάννης /Παπαδόπουλος/",
  "0 @I3@ INDI",
  "1 NAME Μαρία /Παπαδοπούλου/",
  "0 @I4@ INDI",
  "1 NAME Ελένη /Παπαδοπούλου/",
  "0 @F1@ FAM",
  "1 HUSB @I1@",
  "1 CHIL @I3@",
  "0 @F2@ FAM",
  "1 HUSB @I2@",
  "1 WIFE @I3@",
  "1 CHIL @I4@",
  "0 TRLR",
].join("\n");

describe("the sample family", () => {
  it("starts on Δήμος compared with Λέων", () => {
    expect(family.start).toEqual({ person: "I14", compare: "I37" });
    expect(family.fileName).toBeNull();
    expect(family.names.get("I5")).toBe("Βασίλης Καρύδας");
    expect(family.issues).toEqual([]);
  });
});

describe("loading a file", () => {
  it("starts on the first person with a parent and a child, compared with their first parent", () => {
    const loaded = loadFamily(threeGenerations, "tree.ged")!;
    expect(loaded.fileName).toBe("tree.ged");
    expect(loaded.start).toEqual({ person: "I3", compare: "I1" });
  });

  it("starts on the first of two spouses, compared with themselves", () => {
    const text = "0 @I1@ INDI\n0 @I2@ INDI\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n0 TRLR\n";
    expect(loadFamily(text, "x.ged")!.start).toEqual({ person: "I1", compare: "I1" });
  });

  it("returns null for a file with no people", () => {
    expect(loadFamily("0 HEAD\n0 TRLR\n", "x.ged")).toBeNull();
  });

  it("keeps a file's problems", () => {
    const text = [
      "0 @I1@ INDI",
      "0 @I2@ INDI",
      "0 @F1@ FAM",
      "1 HUSB @I1@",
      "1 CHIL @I2@",
      "0 @F2@ FAM",
      "1 HUSB @I2@",
      "1 CHIL @I1@",
      "0 TRLR",
    ].join("\n");
    expect(loadFamily(text, "x.ged")!.issues.map((issue) => issue.code)).toContain("cycle");
  });
});

describe("relations in words", () => {
  it("names what the person is to the other, with the legal degree", () => {
    expect(relationView(family, "I37", "I14", el, "el")).toEqual({
      kind: "related",
      summary: "Παππούς",
      degree: "Συγγένεια εξ αίματος σε ευθεία γραμμή, 2ου βαθμού",
      also: [],
    });
    expect(relationView(family, "I37", "I14", en, "en")).toEqual({
      kind: "related",
      summary: "Grandfather",
      degree: "Related by blood in the direct line, 2nd degree",
      also: [],
    });
  });

  it("lists the other ties", () => {
    expect(relationView(family, "I14", "I17", en, "en")).toEqual({
      kind: "related",
      summary: "Wife",
      degree: null,
      also: ["Second cousin"],
    });
  });

  it("says so when it is the same person or no chain joins them", () => {
    expect(relationView(family, "I14", "I14", en, "en")).toEqual({ kind: "same" });
    const apart = loadFamily(
      "0 @I1@ INDI\n0 @I2@ INDI\n0 @I3@ INDI\n0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@\n0 TRLR\n",
      "x.ged",
    )!;
    expect(relationView(apart, "I1", "I3", en, "en")).toEqual({ kind: "none" });
  });
});

describe("fact lines", () => {
  it("joins the year and the place", () => {
    expect(factLine(1933, "Καρυδούσα")).toBe("1933, Καρυδούσα");
    expect(factLine(1933, undefined)).toBe("1933");
    expect(factLine(undefined, "Καρυδούσα")).toBe("Καρυδούσα");
    expect(factLine(undefined, undefined)).toBeNull();
  });
});
