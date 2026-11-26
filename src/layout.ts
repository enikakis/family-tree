import type { Person } from "@enikakis99/kinship";
import type { Family, UnionRecord } from "./family";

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
/** A parent without known parents still keeps a little room, so the other side gets most of it. */
const EMPTY_WEIGHT = 0.5;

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
 *   (`limit.maxGen` drops below it). A build makes at most `perRow` couples a generation (and at most `perRow + 1` lookups).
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
 */
export function pickAncestors<P extends Person, U extends UnionRecord>(
  family: Family<P, U>,
  id: string,
  width: number,
): Pedigree<P> | null {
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
