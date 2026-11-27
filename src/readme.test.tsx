import { readdirSync, readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { createDisplay } from "./display";
import type { FamilyTreeProps, Person } from "./index";
import { en } from "./locales/en";
import { FamilyView } from "./testing/readme/next-client";
import { readers } from "./testing/readme/own-fields";
import { renderFocus } from "./testing/readme/render-focus";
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

/** The rows of a section's table, below its header, as cells without the backticks. */
function tableRows(text: string): string[][] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim().replaceAll("`", "")),
    );
}

/** The first column of a section's table, without the backticks. */
function firstColumn(text: string): string[] {
  return tableRows(text).map((row) => row[0]!);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the README's examples", () => {
  it("are the files in src/testing/readme/, one tsx block each", () => {
    const files = readdirSync(new URL("./testing/readme/", import.meta.url));
    expect(readme.match(/^```tsx$/gm)).toHaveLength(files.length);
  });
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
    // `FamilyTreeProps` in src/tree/FamilyTree.tsx, in the README's order. Typecheck fails when a
    // name here is not a prop (`satisfies`), or when a prop is missing here (`Unlisted`).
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
    ] as const satisfies readonly (keyof FamilyTreeProps<Person>)[];
    type Unlisted = Exclude<keyof FamilyTreeProps<Person>, (typeof props)[number]>;
    expectTypeOf<Unlisted>().toBeNever();
    expect(firstColumn(section("Props"))).toEqual(props);
  });
});

describe("the README's card example", () => {
  it("is shown as it is", () => {
    readmeBlock("render-focus.tsx");
  });

  it("uses the styled classes", () => {
    const html = renderToString(
      renderFocus({
        id: "nikos",
        sex: "male",
        given: "Nikos",
        surname: "Papadopoulos",
        born: 1920,
        died: 1998,
        bio: "Taught at the village school for forty years.",
      }),
    );
    expect(html).toContain(
      '<dl class="ft-facts"><div><dt>Born</dt><dd>1920</dd></div><div><dt>Died</dt><dd>1998</dd></div></dl>',
    );
    expect(html).toContain('<p class="ft-bio">Taught at the village school for forty years.</p>');
  });

  it("puts the place after the year", () => {
    const html = renderToString(
      renderFocus({
        id: "nikos",
        sex: "male",
        given: "Nikos",
        surname: "Papadopoulos",
        born: 1920,
        birthPlace: "Patras",
        deathPlace: "Athens",
      }),
    );
    expect(html).toBe(
      '<dl class="ft-facts"><div><dt>Born</dt><dd>1920, Patras</dd></div><div><dt>Died</dt><dd>Athens</dd></div></dl>',
    );
  });

  it("is null when there is nothing to show, so the spouses keep the card's whole width", () => {
    expect(renderFocus({ id: "nikos", sex: "male", given: "Nikos", surname: "Papadopoulos" })).toBeNull();
  });
});

describe("the README's Next.js wrapper", () => {
  it("is shown as it is", () => {
    readmeBlock("next-client.tsx");
  });

  it("renders on the server", () => {
    const error = vi.spyOn(console, "error");
    const data = {
      people: [
        { id: "nikos", sex: "male", given: "Nikos", surname: "Papadopoulos" },
        { id: "pavlos", sex: "male", given: "Pavlos", surname: "Papadopoulos" },
      ],
      parents: [["nikos", "pavlos"]],
    } as const;
    const html = renderToString(<FamilyView data={data} id="pavlos" />);
    expect(html).toContain('aria-label="Family tree: Pavlos Papadopoulos"');
    expect(error).not.toHaveBeenCalled();
  });
});

describe("the README's theming", () => {
  // The theme blocks of the stylesheet: light, dark with the system, and dark on request, each as
  // its `--ft-*` declarations. The properties the stylesheet sets elsewhere for itself are not the
  // app's to set.
  const css = read("./style.css");
  const themeBlock = /:where\(\.ft-root(:not\(\[data-ft-theme="light"\]\)|\[data-ft-theme="dark"\])?\)\s*\{([^}]*)\}/g;
  const blocks = [...css.matchAll(themeBlock)].map(([, selector = "", body]) => ({
    dark: selector !== "",
    values: new Map([...body!.matchAll(/(--ft-[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name!, value!])),
  }));
  const light = blocks.find((block) => !block.dark)!.values;
  const dark = blocks.find((block) => block.dark)!.values;

  it("finds the light block and the two dark blocks, which agree", () => {
    expect(blocks.map((block) => block.dark)).toEqual([false, true, true]);
    expect(blocks[1]!.values).toEqual(blocks[2]!.values);
  });

  it("lists every custom property of the theme", () => {
    const declared = new Set([...light.keys(), ...dark.keys()]);
    const listed = firstColumn(section("Theming"));
    expect([...new Set(listed)].sort()).toEqual([...declared].sort());
    expect(listed).toHaveLength(new Set(listed).size);
  });

  it("gives each one its light and dark values", () => {
    // Columns: property, what it sets, light, dark; "the same" where dark keeps the light value.
    const shown = Object.fromEntries(
      tableRows(section("Theming")).map(([name, , lightValue, darkValue]) => [
        name,
        { light: lightValue, dark: darkValue },
      ]),
    );
    const names = new Set([...light.keys(), ...dark.keys()]);
    const declared = Object.fromEntries(
      [...names].map((name) => [name, { light: light.get(name), dark: dark.get(name) ?? "the same" }]),
    );
    expect(shown).toEqual(declared);
  });
});

describe("the README's layout entry", () => {
  it("lists every value the entry exports", async () => {
    const layout = await import("./layout");
    // A cell is a call, `createFamily(data, options?)`, or names joined by commas.
    const listed = firstColumn(section("The layout without React")).flatMap((cell) =>
      cell.replace(/\(.*\)/, "").split(", "),
    );
    expect(listed.sort()).toEqual(Object.keys(layout).sort());
  });
});
