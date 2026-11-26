import type { Person } from "@enikakis99/kinship";
import type { Family, UnionRecord } from "./family";

export type { Person, Sex } from "@enikakis99/kinship";
export {
  createFamily,
  type Family,
  type FamilyInput,
  type FamilyOptions,
  type Spouse,
  type UnionRecord,
} from "./family";

/*
 * The shape of the tree around one person, as plain data, with widths in rem: which ancestors fit
 * the width, and how densely each generation is drawn. The component draws it; nothing here touches
 * the page, so it can be tested, and used without React, on its own.
 */

/* ---------- Ancestors: a pedigree that widens upwards ---------- */

/** A couple of parents, and above each of them their own parents (when known and shown). */
export type AncestorCouple<P extends Person> = {
  /** 1 for the parents, 2 for the grandparents, … */
  gen: number;
  childId: string;
  persons: P[];
  ups: (AncestorCouple<P> | null)[];
};

/** How a generation's couples are drawn: full cards, smaller ones, or given names only (the top row). */
export type RowMode = { mode: "full" | "mid" | "mini"; colWidth: number };

export type Pedigree<P extends Person> = { root: AncestorCouple<P>; modes: Record<number, RowMode>; top: number };

/** Widths in rem below which a couple's card no longer fits in that mode. */
const FULL = 14;
const MID = 8.75;
const MINI = 4.75;
/**
 * The share of width (in couples of the top row) a parent with no known parents keeps in the
 * ancestors part, so the other side gets most of it.
 */
export const EMPTY_WEIGHT = 0.5;

const sexOrder = (person: Person) => (person.sex === "male" ? 0 : person.sex === "female" ? 1 : 2);

/**
 * A person's parents, father first, then mother, then any of unknown sex, so couples always read the
 * same way; parents of the same sex stay in kinship's order (oldest first, then as listed).
 */
export function parentsInOrder<P extends Person, U extends UnionRecord>(family: Family<P, U>, id: string): P[] {
  return [...family.parents(id)].sort((a, b) => sexOrder(a) - sexOrder(b));
}

/** How far a build may go. */
type Limit = {
  /** The highest generation to build; lowered when a generation is cut. */
  maxGen: number;
  /** The most couples a generation can hold and still be drawn. */
  perRow: number;
  /** The couples built so far, by generation. */
  couples: number[];
};

/**
 * The couple of `childId`'s parents at generation `gen`, and above each of them their own parents,
 * up to `limit.maxGen`. Two guards for data the site never had:
 * - Cycles: a parent already on `line` (the child, the child's child in the pedigree, … down to the
 *   person) is left out, as if unknown, so a person recorded as their own ancestor ends the line.
 * - Pedigree collapse: when cousins marry, the same ancestors come back on many branches and a
 *   generation can double each time. A generation's couples share one row, so a generation with
 *   more than `limit.perRow` couples can never be drawn: it and every generation above it are cut
 *   (`limit.maxGen` drops below it). A build holds at most `perRow` couples a generation, so
 *   its work is bounded by `perRow` times the generations.
 */
function buildCouple<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  childId: string,
  gen: number,
  limit: Limit,
  line: Set<string>,
): AncestorCouple<P> | null {
  if (gen > limit.maxGen) return null;
  const persons = parentsInOrder(family, childId).filter((parent) => !line.has(parent.id));
  if (persons.length === 0) return null;
  limit.couples[gen] = (limit.couples[gen] ?? 0) + 1;
  if (limit.couples[gen] > limit.perRow) {
    limit.maxGen = gen - 1;
    return null;
  }
  const ups = persons.map((parent) => {
    line.add(parent.id);
    const up = buildCouple(family, parent.id, gen + 1, limit, line);
    line.delete(parent.id);
    return up;
  });
  return { gen, childId, persons, ups };
}

/** How much width a couple's branch needs, counted in couples of its top row. */
export function leafWeight<P extends Person>(couple: AncestorCouple<P>): number {
  if (!couple.ups.some(Boolean)) return 1;
  return couple.ups.reduce((sum, up) => sum + (up ? leafWeight(up) : EMPTY_WEIGHT), 0);
}

/** The narrowest width a couple gets in each generation, when the whole row has `width` rem. */
function narrowestPerGeneration<P extends Person>(
  couple: AncestorCouple<P>,
  width: number,
  result: Record<number, number>,
): void {
  result[couple.gen] = Math.min(result[couple.gen] ?? Infinity, width);
  if (!couple.ups.some(Boolean)) return;
  const weights = couple.ups.map((up) => (up ? leafWeight(up) : EMPTY_WEIGHT));
  const total = weights.reduce((a, b) => a + b, 0);
  couple.ups.forEach((up, i) => {
    if (up) narrowestPerGeneration(up, (width * weights[i]) / total, result);
  });
}

/** The highest generation in a pedigree. */
const depthOf = <P extends Person>(couple: AncestorCouple<P>): number =>
  Math.max(couple.gen, ...couple.ups.map((up) => (up ? depthOf(up) : 0)));

/**
 * The ancestors to draw in `width` rem: as many generations as fit, up to the oldest known
 * ancestor, and how densely each generation is drawn. Null when the person has no known parents.
 *
 * A generation's couples share the width, so one with more couples than fit side by side as given
 * names (`width / MINI`) cannot fit in any pedigree that reaches it; the build cuts it and the
 * generations above it (see `buildCouple`), and the search starts below them, where it would have
 * ended up anyway.
 *
 * `width` is a finite width in rem, as measured; anything else throws a `RangeError`. The build
 * recurses, so a cycle or a line thousands of generations long can exceed the call stack
 * (realistic data is far below).
 */
export function pickAncestors<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  id: string,
  width: number,
): Pedigree<P> | null {
  if (!Number.isFinite(width)) throw new RangeError("pickAncestors: width must be a finite number of rem");
  // The parents' couple is always drawn, however narrow the width.
  const perRow = width >= MINI ? Math.floor(width / MINI) : 1;
  const limit: Limit = { maxGen: Infinity, perRow, couples: [] };
  const known = buildCouple(family, id, 1, limit, new Set([id]));
  if (!known) return null;
  // `known` may still hold couples built above a cut found later; the search starts below the cut,
  // and the builds below it never go past `perRow`.
  for (let maxGen = Math.min(depthOf(known), limit.maxGen); maxGen >= 1; maxGen--) {
    const root = buildCouple(family, id, 1, { maxGen, perRow, couples: [] }, new Set([id]))!;
    const widths: Record<number, number> = {};
    narrowestPerGeneration(root, width, widths);
    const top = Math.max(...Object.keys(widths).map(Number));
    // Only the top row may shrink to given names.
    const fits = Object.entries(widths).every(([gen, w]) =>
      Number(gen) === top ? w >= (top === 1 ? MID : MINI) : w >= MID,
    );
    if (fits || maxGen === 1) {
      const modes: Record<number, RowMode> = {};
      for (const [gen, w] of Object.entries(widths)) {
        const mode = w >= FULL ? "full" : w >= MID ? "mid" : "mini";
        const colWidth = mode === "full" ? Math.min(9, (w - 1) / 2) : mode === "mid" ? Math.min(6.5, (w - 0.5) / 2) : 0;
        modes[Number(gen)] = { mode, colWidth };
      }
      return { root, modes, top };
    }
  }
  return null;
}

/* ---------- Siblings ---------- */

/** A brother or sister, and whether they share only one parent with the person. */
export type Sibling<P> = { person: P; half: boolean };

/**
 * Brothers and sisters by birth: older and younger when both birth years are known, and those
 * whose order is unknown (no year for them or for the person), who are not called either.
 * An unknown id has none.
 */
export function siblingsOf<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  id: string,
): { older: Sibling<P>[]; younger: Sibling<P>[]; unknown: Sibling<P>[] } {
  const self = family.byId.get(id);
  const all = family
    .siblings(id)
    .map((sibling): Sibling<P> => ({ person: sibling, half: family.areHalfSiblings(id, sibling.id) }));
  const born = self ? family.born(self) : undefined;
  const yearOf = (sibling: Sibling<P>) => family.born(sibling.person);
  const known = (sibling: Sibling<P>) => born !== undefined && yearOf(sibling) !== undefined;
  return {
    older: all.filter((sibling) => known(sibling) && yearOf(sibling)! < born!),
    younger: all.filter((sibling) => known(sibling) && yearOf(sibling)! >= born!),
    unknown: all.filter((sibling) => !known(sibling)),
  };
}

/* ---------- Descendants ---------- */

/**
 * A person's children by one other parent, in one of three shapes:
 * - a marriage: `union` and `other` are set;
 * - a co-parent with no recorded marriage: `union` is null, `other` is set;
 * - children of no known other parent: `union` and `other` are both null.
 */
export type UnionGroup<P extends Person, U extends UnionRecord = UnionRecord> = {
  union: U | null;
  other: P | null;
  children: P[];
};

/**
 * A person's children grouped by other parent: first the marriages, in marriage order (those
 * without children are kept, so spouses can be listed); then co-parents with no recorded
 * marriage, in the order of their first child; last the children of no known other parent.
 * An unknown id has no groups.
 */
export function unionGroups<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  id: string,
): UnionGroup<P, U>[] {
  const children = family.children(id);
  const used = new Set<string>();
  const groups = family.spouses(id).map(({ union, person }): UnionGroup<P, U> => {
    const shared = children.filter((child) => family.parents(child.id).some((parent) => parent.id === person.id));
    for (const child of shared) used.add(child.id);
    return { union, other: person, children: shared };
  });
  // A child has at most two parents, so at most one other parent here.
  const coParents = new Map<string, UnionGroup<P, U>>();
  const unknown: P[] = [];
  for (const child of children) {
    if (used.has(child.id)) continue;
    const other = family.parents(child.id).find((parent) => parent.id !== id);
    if (!other) {
      unknown.push(child);
      continue;
    }
    const group = coParents.get(other.id);
    if (group) group.children.push(child);
    else coParents.set(other.id, { union: null, other, children: [child] });
  }
  groups.push(...coParents.values());
  if (unknown.length) groups.push({ union: null, other: null, children: unknown });
  return groups;
}

/** How deep the descendants are drawn; deeper branches end in a link. */
export const DESCENDANT_DEPTH = 4;
/** Children shown before «show more». */
export const CHILDREN_SHOWN = 8;

/**
 * Everyone descended from a person (each counted once, so a cycle in the data ends). It recurses,
 * so a line thousands of generations long can exceed the call stack (realistic data is far below).
 */
export function descendantCount<P extends Person, U extends UnionRecord>(family: Family<P, U>, id: string): number {
  const seen = new Set<string>();
  const count = (from: string): number => {
    let total = 0;
    for (const child of family.children(from)) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      total += 1 + count(child.id);
    }
    return total;
  };
  return count(id);
}

/**
 * How many leaves a branch has down to the drawn depth: the width it needs as a tree. `depth` is
 * the person's own depth, 1 for a child of the person whose descendants are drawn.
 */
export function leafCount<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  id: string,
  depth: number,
): number {
  const children = family.children(id);
  if (children.length === 0 || depth >= DESCENDANT_DEPTH) return 1;
  return children.reduce((sum, child) => sum + leafCount(family, child.id, depth + 1), 0);
}

/** Room per leaf (rem) when the descendants are drawn as a branching tree instead of a list. */
const LEAF_WIDTH = 10.5;
/** Below this width (rem) descendants are always a list. */
const TREE_MIN_WIDTH = 44;

/**
 * Whether the descendants fit as a top-down tree in `width` rem (a finite width, as measured);
 * otherwise they are an indented list.
 */
export function descendantsFitAsTree<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  groups: UnionGroup<P, U>[],
  width: number,
): boolean {
  const leaves = groups.reduce(
    (sum, group) => sum + group.children.reduce((s, child) => s + leafCount(family, child.id, 1), 0),
    0,
  );
  return (
    width >= TREE_MIN_WIDTH && leaves * LEAF_WIDTH <= width && groups.every((g) => g.children.length <= CHILDREN_SHOWN)
  );
}
