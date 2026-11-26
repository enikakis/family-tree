import { describe, expect, it } from "vitest";
import { identifierPart, transitionNames } from "./moving";

/** What `useId` gives in React 18, 19.0–19.1 and 19.2 on, and with an `identifierPrefix` set by the app. */
const ids = [":r1:", ":R2b:", "«r1»", "_r_1_", "_r_1b_", "my app:r1:", "my_app:r1:", "my-app:r1:", "1:r1:"];

describe("identifierPart", () => {
  it("makes useId's ids safe in a CSS identifier after a prefix", () => {
    for (const id of ids) expect(`ft-${identifierPart(id)}`, id).toMatch(/^ft-[A-Za-z0-9_-]*$/);
  });

  it("keeps ids apart", () => {
    const parts = ids.map(identifierPart);
    expect(new Set(parts).size).toBe(ids.length);
  });

  it("keeps letters, digits and underscores as they are", () => {
    expect(identifierPart("_r_1b_")).toBe("_r_1b_");
    expect(identifierPart(":r1:")).toBe("-3a-r1-3a-");
  });
});

describe("transitionNames", () => {
  it("names a person by their position in the people, not by their id", () => {
    const name = transitionNames("_r_1_", [{ id: "I 1" }, { id: 'a"b' }]);
    expect(name("I 1")).toBe("ft-_r_1_-p0");
    expect(name('a"b')).toBe("ft-_r_1_-p1");
    expect(name("nobody")).toBeUndefined();
  });

  it("takes the last position of an id listed twice, the person kinship keeps", () => {
    const name = transitionNames("_r_1_", [{ id: "a" }, { id: "b" }, { id: "a" }]);
    expect(name("a")).toBe("ft-_r_1_-p2");
  });
});
