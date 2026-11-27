// The demo's pure logic: no DOM, so Vitest can test it directly.

/** The languages on offer. */
export type Lang = "el" | "en";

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
