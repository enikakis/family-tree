// The demo's pure logic: no DOM, so Vitest can test it directly.

/** The languages on offer. */
export type Lang = "el" | "en";

const isLang = (code: string): code is Lang => code === "el" || code === "en";

/** The page's colours: the system's, or the light or dark ones whatever the system says. */
export type Theme = "system" | "light" | "dark";

/** What the URL hash keeps: the person in the middle, the person to compare with, the language. */
export type ViewState = { person: string | null; compare: string | null; lang: Lang | null };

/** Reads `#person=I14&compare=I37&lang=el` (the `#` is optional); what is missing, empty or unknown is null. */
export function parseHash(hash: string): ViewState {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const text = (key: string) => {
    const value = params.get(key)?.trim();
    return value ? value : null;
  };
  const lang = text("lang");
  return { person: text("person"), compare: text("compare"), lang: lang !== null && isLang(lang) ? lang : null };
}

/** Writes the state as a hash, keys in that order, leaving out what is null; `""` when all are. */
export function serialiseHash(state: ViewState): string {
  const params = new URLSearchParams();
  if (state.person !== null) params.set("person", state.person);
  if (state.compare !== null) params.set("compare", state.compare);
  if (state.lang !== null) params.set("lang", state.lang);
  const query = params.toString();
  return query ? `#${query}` : "";
}

/** The first of the visitor's languages (`navigator.languages`) that the demo offers; else English. */
export function preferredLanguage(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const code = tag.toLowerCase().split("-")[0] ?? "";
    if (isLang(code)) return code;
  }
  return "en";
}

/** The theme kept in storage; the system's when nothing, or nothing known, is kept. */
export function readTheme(stored: string | null): Theme {
  return stored === "light" || stored === "dark" ? stored : "system";
}

/** The library's names are in-sentence forms («θεία», "first cousin"); this is the display form. */
export function capitalise(text: string, lang: string): string {
  const [first, ...rest] = text;
  return first === undefined ? text : first.toLocaleUpperCase(lang) + rest.join("");
}

/** A person as the pickers list them. */
export type Listed = { id: string; name: string; born?: number | undefined };

/**
 * A label for each person in the pickers, by id: the name with the birth year when known, made
 * unique with the id when two people would otherwise read the same.
 */
export function pickerLabels(people: readonly Listed[]): Map<string, string> {
  const plain = (person: Listed) => (person.born === undefined ? person.name : `${person.name} (${person.born})`);
  const counts = new Map<string, number>();
  for (const person of people) counts.set(plain(person), (counts.get(plain(person)) ?? 0) + 1);
  return new Map(
    people.map((person) => {
      const label = plain(person);
      return [person.id, counts.get(label)! > 1 ? `${label} [${person.id}]` : label];
    }),
  );
}

/**
 * The person a picker's text means: an exact label, else the one label or name that matches it
 * ignoring case and extra spaces. Null when nothing or more than one person matches.
 */
export function resolvePerson(text: string, labels: ReadonlyMap<string, string>, names: ReadonlyMap<string, string>) {
  for (const [id, label] of labels) if (label === text) return id;
  const wanted = normalise(text);
  if (!wanted) return null;
  const matches = new Set<string>();
  for (const [id, label] of labels) if (normalise(label) === wanted) matches.add(id);
  for (const [id, name] of names) if (normalise(name) === wanted) matches.add(id);
  return matches.size === 1 ? [...matches][0]! : null;
}

const normalise = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase();
