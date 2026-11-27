import { describe, expect, it } from "vitest";
import { capitalise, pickerLabels } from "./logic";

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
});
