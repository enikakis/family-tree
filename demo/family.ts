// The demo's family: a GEDCOM file read into a tree, and how two of its people are related in words.
import {
  createTree,
  describeRelation,
  type KinshipLocale,
  relate,
  type Tree,
  type TreeIssue,
  validateTree,
} from "@enikakis99/kinship";
import { fromGedcom, type GedcomInput, type GedcomPerson } from "@enikakis99/kinship/gedcom";
import { capitalise, type Lang, pickerLabels } from "./logic";

export type DemoFamily = {
  input: GedcomInput;
  tree: Tree<GedcomPerson>;
  /** id to the person's name. */
  names: ReadonlyMap<string, string>;
  /** id to the label the pickers show. */
  labels: ReadonlyMap<string, string>;
  issues: readonly TreeIssue[];
  /** The loaded file's name; null for the sample. */
  fileName: string | null;
  start: { person: string; compare: string };
};

/** Where the sample opens: Δήμος, compared with his great-grandson Λέων. */
const SAMPLE_START = { person: "I14", compare: "I37" };

/**
 * The family in a GEDCOM file's text; null when the file has no people. `fileName` is null for the
 * sample, which opens on a chosen pair; a file opens on its first person with a parent and a child.
 */
export function loadFamily(text: string, fileName: string | null): DemoFamily | null {
  const input = fromGedcom(text);
  if (input.people.length === 0) return null;
  const tree = createTree(input, { born: (person) => person.born });
  const names = new Map(input.people.map((person) => [person.id, tree.name(person)]));
  const labels = pickerLabels(
    input.people.map((person) => ({ id: person.id, name: tree.name(person), born: person.born })),
  );
  return {
    input,
    tree,
    names,
    labels,
    issues: validateTree(input).issues,
    fileName,
    start: fileName === null ? SAMPLE_START : startOf(tree, input),
  };
}

/** The first person with a parent and a child, else with any relative, else the first person. */
function startOf(tree: Tree<GedcomPerson>, input: GedcomInput): { person: string; compare: string } {
  const { people } = input;
  const person =
    people.find((p) => tree.parents(p.id).length > 0 && tree.children(p.id).length > 0) ??
    people.find((p) => tree.parents(p.id).length + tree.children(p.id).length + tree.spouses(p.id).length > 0) ??
    people[0]!;
  const compare = tree.parents(person.id)[0] ?? tree.children(person.id)[0] ?? person;
  return { person: person.id, compare: compare.id };
}

export type RelationView =
  | { kind: "same" }
  | { kind: "none" }
  | { kind: "related"; summary: string; degree: string | null; also: string[] };

/** What `person` is to `compare`, in words: the main relationship, its legal degree, the other ties. */
export function relationView(
  family: DemoFamily,
  compare: string,
  person: string,
  locale: KinshipLocale,
  lang: Lang,
): RelationView {
  if (compare === person) return { kind: "same" };
  const relation = relate(family.tree, compare, person);
  if (relation === null) return { kind: "none" };
  const text = describeRelation(family.tree, relation, locale);
  return {
    kind: "related",
    summary: capitalise(text.main.summary, lang),
    degree: text.main.degree,
    also: text.others.map((other) => capitalise(other.summary, lang)),
  };
}

/** A year and a place on one line: "1933, Καρυδούσα", either alone, or null when neither is known. */
export function factLine(year: number | undefined, place: string | undefined): string | null {
  const parts = [year === undefined ? null : String(year), place ?? null].filter((part) => part !== null);
  return parts.length === 0 ? null : parts.join(", ");
}
