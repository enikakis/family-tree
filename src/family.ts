import { createTree, type Person, type Tree } from "@enikakis99/kinship";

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

/** A year counts only when it is a finite number. */
const finiteOrUndefined = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

/**
 * Wraps kinship's `createTree` with what the tree view needs besides: siblings (full and half) and
 * each person's marriages with their union records, in marriage order.
 */
export function createFamily<P extends Person, U extends UnionRecord = UnionRecord>(
  input: FamilyInput<P, U>,
  options: FamilyOptions<P, U> = {},
): Family<P, U> {
  const readBorn = options.born ?? ((person: P): unknown => (person as { born?: unknown }).born);
  const readMarried = options.married ?? ((union: U): unknown => (union as { married?: unknown }).married);
  const born = (person: P): number | undefined => finiteOrUndefined(readBorn(person));
  const married = (union: U): number | undefined => finiteOrUndefined(readMarried(union));
  const tree = createTree(input, { name: options.name, born });

  const position = new Map<string, number>();
  input.people.forEach((person, index) => {
    // Kinship keeps the last person recorded under an id, so the last position counts.
    position.set(person.id, index);
  });
  // Birth year (unknown last), then position in `people`: kinship's order.
  const byBirth = (x: P, y: P): number => {
    const bx = born(x);
    const by = born(y);
    if (bx !== by) {
      if (bx === undefined) return 1;
      if (by === undefined) return -1;
      return bx - by;
    }
    return (position.get(x.id) ?? 0) - (position.get(y.id) ?? 0);
  };

  // Every union naming two different known people, the first of each pair only, with its position.
  const unionsOf = new Map<string, { other: P; union: U; index: number }[]>();
  const seenPairs = new Set<string>();
  (input.unions ?? []).forEach((union, index) => {
    const first = tree.byId.get(union.a);
    const second = tree.byId.get(union.b);
    if (!first || !second || first === second) return;
    const key = JSON.stringify(union.a < union.b ? [union.a, union.b] : [union.b, union.a]);
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    for (const [self, other] of [
      [first, second],
      [second, first],
    ] as const) {
      const list = unionsOf.get(self.id) ?? [];
      list.push({ other, union, index });
      unionsOf.set(self.id, list);
    }
  });

  return {
    tree,
    byId: tree.byId,
    parents: (id) => tree.parents(id),
    children: (id) => tree.children(id),
    areHalfSiblings: (a, b) => tree.areHalfSiblings(a, b),
    born,
    siblings(id) {
      const found = new Map<string, P>();
      for (const parent of tree.parents(id)) {
        for (const child of tree.children(parent.id)) {
          if (child.id !== id) found.set(child.id, child);
        }
      }
      return [...found.values()].sort(byBirth);
    },
    spouses(id) {
      const list = unionsOf.get(id) ?? [];
      return [...list]
        .sort((x, y) => {
          const mx = married(x.union);
          const my = married(y.union);
          if (mx !== my) {
            if (mx === undefined) return 1;
            if (my === undefined) return -1;
            return mx - my;
          }
          return x.index - y.index;
        })
        .map(({ other, union }) => ({ person: other, union }));
    },
  };
}
