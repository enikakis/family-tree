import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDisplay } from "./display";
import { en } from "./locales/en";
import { readers } from "./testing/readme/own-fields";
import { App } from "./testing/readme/usage";

// The README's examples are the files in src/testing/readme/, shown whole, so they cannot drift
// from the code: these checks compare the text, and typecheck compiles the files.

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const readme = read("../README.md");

/** Checks that the README shows an example file whole, as it is, in a fenced `tsx` block. */
function readmeBlock(file: string): void {
  const text = read(`./testing/readme/${file}`).trim();
  expect(readme).toContain(`\`\`\`tsx\n${text}\n\`\`\``);
}

/** The text of a README section, from its `## ` heading to the next one. */
function section(heading: string): string {
  const [, after = ""] = readme.split(new RegExp(`^## ${heading}$`, "m"));
  return after.split(/^## /m)[0]!;
}

/** The first column of a section's table, without the backticks. */
function firstColumn(text: string): string[] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) => line.split("|")[1]!.trim().replaceAll("`", ""));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the README's usage example", () => {
  it("is shown as it is", () => {
    readmeBlock("usage.tsx");
  });

  it("renders on the server", () => {
    const error = vi.spyOn(console, "error");
    const html = renderToString(<App />);
    expect(html).toContain('class="ft-root"');
    expect(html).toContain('aria-label="Family tree: Pavlos Papadopoulos"');
    expect(error).not.toHaveBeenCalled();
  });
});

describe("the README's readers example", () => {
  it("is shown as it is", () => {
    readmeBlock("own-fields.tsx");
  });

  it("reads other field names", () => {
    const show = createDisplay(en, readers);
    const DASH = "⁠–⁠"; // a dash that never breaks away from the years
    const eleni = {
      id: "eleni",
      sex: "female",
      firstName: "Eleni",
      lastName: "Papadopoulou",
      birthYear: 1950,
      deathYear: 2021,
      image: "/photos/eleni.jpg",
    } as const;
    expect(show.name(eleni)).toBe("Eleni Papadopoulou");
    expect(show.initials(eleni)).toBe("EP");
    expect(show.years(eleni)).toBe(`1950${DASH}2021`);
    expect(show.photo(eleni)).toBe("/photos/eleni.jpg");

    const pavlos = {
      id: "pavlos",
      sex: "male",
      firstName: "Pavlos",
      lastName: "Papadopoulos",
      birthYear: 1953,
    } as const;
    expect(show.years(pavlos)).toBe(`1953${DASH}`);
    expect(show.photo(pavlos)).toBeUndefined();
  });
});

describe("the README's props", () => {
  it("lists every prop in its table, in order", () => {
    // Mirrors `FamilyTreeProps` in src/tree/FamilyTree.tsx: add a prop there, add it here and in the README.
    const props = [
      "data",
      "focus",
      "href",
      "onOpen",
      "locale",
      "person",
      "union",
      "renderFocus",
      "nameLang",
      "theme",
      "className",
    ];
    expect(firstColumn(section("Props"))).toEqual(props);
  });
});
