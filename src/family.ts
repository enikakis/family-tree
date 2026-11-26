import type { Person, Tree } from "@enikakis99/kinship";

/** A marriage as your data records it: the two spouses' ids, and any fields of yours. */
export type UnionRecord = { a: string; b: string };

export type FamilyInput<P extends Person, U extends UnionRecord> = {
  people: readonly P[];
  parents?: readonly (readonly [parentId: string, childId: string])[];
  unions?: readonly U[];
};

export type FamilyOptions<P extends Person, U extends UnionRecord> = {
  name?: (person: P) => string;
  born?: (person: P) => number | undefined;
  married?: (union: U) => number | undefined;
};

export type Spouse<P, U> = { person: P; union: U };

export type Family<P extends Person, U extends UnionRecord> = {
  readonly tree: Tree<P>;
  readonly byId: ReadonlyMap<string, P>;
  parents(id: string): P[];
  children(id: string): P[];
  siblings(id: string): P[];
  areHalfSiblings(a: string, b: string): boolean;
  spouses(id: string): Spouse<P, U>[];
  born(person: P): number | undefined;
};
