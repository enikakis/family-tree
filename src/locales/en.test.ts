import { describe, expect, it } from "vitest";
import { en } from "./en";

describe("en", () => {
  it("keeps the given name as it is after «with»", () => {
    expect(en.with({ given: "Μαρία", sex: "female" })).toBe("With Μαρία");
    expect(en.childrenWith({ given: "Μαρία", sex: "female" })).toBe("Children with Μαρία");
  });

  it("names the generations", () => {
    expect(en.generationUp(1)).toBe("Parents");
    expect(en.generationUp(4)).toBe("2nd great-grandparents");
    expect(en.generationUp(13)).toBe("11th great-grandparents");
    expect(en.generationDown(5)).toBe("3rd great-grandchildren");
  });

  it("counts children and descendants", () => {
    expect(en.childCount(1)).toBe("1 child");
    expect(en.childCount(3)).toBe("3 children");
    expect(en.moreDescendants(1)).toBe("+ 1 descendant · see");
    expect(en.moreDescendants(5)).toBe("+ 5 descendants · see");
  });

  it("quotes and names the birth surname", () => {
    expect(en.quote("Bobby")).toBe("“Bobby”");
    expect(en.nee("Smith")).toBe("née Smith");
  });
});
