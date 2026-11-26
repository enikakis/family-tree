import { describe, expect, it } from "vitest";
import { el } from "./el";

describe("el", () => {
  it("uses the Greek article and the accusative after «με»", () => {
    expect(el.with({ given: "Παύλος", sex: "male" })).toBe("Με τον Παύλο");
    expect(el.with({ given: "Γιώργης", sex: "male" })).toBe("Με τον Γιώργη");
    expect(el.with({ given: "Μαρία", sex: "female" })).toBe("Με τη Μαρία");
    expect(el.with({ given: "Άννα", sex: "female" })).toBe("Με την Άννα");
    expect(el.with({ given: "Κατερίνα", sex: "female" })).toBe("Με την Κατερίνα");
    expect(el.childrenWith({ given: "Παύλος", sex: "male" })).toBe("Παιδιά με τον Παύλο");
  });

  it("keeps the bare name when the sex is unknown", () => {
    expect(el.with({ given: "Ανδρέας", sex: "unknown" })).toBe("Με Ανδρέας");
  });

  it("counts children and descendants", () => {
    expect(el.childCount(1)).toBe("1 παιδί");
    expect(el.childCount(3)).toBe("3 παιδιά");
    expect(el.moreDescendants(1)).toBe("+ 1 απόγονος · δείτε");
    expect(el.moreDescendants(5)).toBe("+ 5 απόγονοι · δείτε");
  });

  it("names the generations", () => {
    expect(el.generationUp(1)).toBe("Γονείς");
    expect(el.generationUp(5)).toBe("Προ-προ-προπαππούδες");
    expect(el.generationUp(7)).toBe("Πρόγονοι 7ης γενιάς");
    expect(el.generationDown(2)).toBe("Εγγόνια");
  });

  it("quotes and names the birth surname", () => {
    expect(el.quote("Μπάρμπας")).toBe("«Μπάρμπας»");
    expect(el.nee("Παπαδοπούλου")).toBe("το γένος Παπαδοπούλου");
  });
});
