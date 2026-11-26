import type { Sex } from "@enikakis99/kinship";

/** The tree's texts in one language. `el` and `en` come with the package; write your own for others. */
export type FamilyTreeLocale = {
  /** BCP 47 tag of the texts: "el", "en". */
  lang: string;
  /** The region's label. */
  treeOf(name: string): string;
  ancestors: string;
  /** Screen-reader text before a couple. */
  parentsOf(name: string): string;
  moreAncestors: string;
  moreAncestorsShort: string;
  siblings: string;
  olderSiblings: string;
  youngerSiblings: string;
  halfSibling: string;
  spouse: string;
  spouses: string;
  wedding(date: string): string;
  descendants: string;
  children: string;
  otherChildren: string;
  /** "Children with Maria", with whatever article or case the language needs. */
  childrenWith(other: { given: string; sex: Sex }): string;
  /** "With Maria". */
  with(other: { given: string; sex: Sex }): string;
  withUnknown: string;
  /** "1 child" / "3 children". */
  childCount(count: number): string;
  /** "+ 1 descendant · see" / "+ 5 descendants · see". */
  moreDescendants(count: number): string;
  showMore(count: number): string;
  noRelatives: string;
  /** The generations of ancestors, 1 being the parents. */
  generationUp(n: number): string;
  generationUpShort(n: number): string;
  /** The generations of descendants, 1 being the children. */
  generationDown(n: number): string;
  generationDownShort(n: number): string;
  /** «γ.», "b.". */
  bornAbbr: string;
  /** «π.», "d.". */
  diedAbbr: string;
  /** «το γένος Χ», "née X". */
  nee(surname: string): string;
  /** «x», “x”. */
  quote(text: string): string;
};
