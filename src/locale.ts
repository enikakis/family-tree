import type { Sex } from "@enikakis99/kinship";

/**
 * The tree's texts in one language. `el` and `en` come with the package; write your own for others.
 * Each text says where it appears: shown on the page, or read only by screen readers.
 */
export type FamilyTreeLocale = {
  /** BCP 47 tag of the texts ("el", "en"): the `lang` of the tree's root element. */
  lang: string;
  /** Screen readers: the name of the tree's region, "Family tree: Maria Papadopoulou". */
  treeOf(name: string): string;
  /** Screen readers: the name of the ancestors' part. */
  ancestors: string;
  /** Screen readers: read before a couple of parents, "Maria Papadopoulou, parents:". */
  parentsOf(name: string): string;
  /**
   * Screen readers: read after a parent on the top row whose own parents are known but did not
   * fit, "(more ancestors are known)".
   */
  moreAncestors: string;
  /** Shown: the label on that parent's mark, in full-size cards ("Ancestors"). */
  moreAncestorsShort: string;
  /**
   * Shown: the caption of a side not called older or younger: the only side with siblings, or a
   * right side where someone's order is not known. Screen readers: the name of the siblings' part.
   */
  siblings: string;
  /** Shown: the caption above the older siblings, on the left, when there are siblings on the right too. */
  olderSiblings: string;
  /**
   * Shown: the caption above the younger siblings, on the right, when there are older siblings on
   * the left and the order of everyone on the right is known.
   */
  youngerSiblings: string;
  /** Shown: the tag on a half-sibling's card. */
  halfSibling: string;
  /**
   * Shown: the heading above the person's one spouse, in their card; screen readers: read before
   * a descendant's spouses ("Spouse: …").
   */
  spouse: string;
  /** Shown: the heading above the person's spouses when there are two or more. */
  spouses: string;
  /**
   * Shown: the wedding, on a spouse's card and in the caption above a marriage's children; `date`
   * is the year and the place, as far as they are known ("1948, Patra").
   */
  wedding(date: string): string;
  /** Screen readers: the name of the descendants' part. */
  descendants: string;
  /** Shown: the caption above the person's children when no other parent is known for any of them. */
  children: string;
  /** Shown: the caption above the children of an unknown other parent, after the other groups. */
  otherChildren: string;
  /**
   * Shown: the caption above the person's children with one other parent, "Children with Maria",
   * with whatever article or case the language needs.
   */
  childrenWith(other: { given: string; sex: Sex }): string;
  /** Shown: the smaller caption above a descendant's children with one of two or more partners, "With Maria". */
  with(other: { given: string; sex: Sex }): string;
  /** Shown: the same smaller caption, for children of an unknown other parent. */
  withUnknown: string;
  /** Shown: in the caption above the person's children, after the wedding, "1 child" / "3 children". */
  childCount(count: number): string;
  /**
   * Shown: the link below someone in the last generation drawn whose descendants go on,
   * "+ 1 descendant · see" / "+ 5 descendants · see".
   */
  moreDescendants(count: number): string;
  /** Shown: the button after the first eight children of a list, "Show 3 more". */
  showMore(count: number): string;
  /** Shown: in the person's card when no parents, spouses or children are recorded. */
  noRelatives: string;
  /** Shown: the label of a generation of ancestors in the side gutter, 1 being the parents. */
  generationUp(n: number): string;
  /** Shown: the same label where the long one does not fit; where this does not either, none. */
  generationUpShort(n: number): string;
  /** Shown: the label of a generation of descendants in the side gutter, 1 being the children. */
  generationDown(n: number): string;
  /** Shown: the same label where the long one does not fit; where this does not either, none. */
  generationDownShort(n: number): string;
  /** Shown: before the year of birth of someone living, «γ.», "b.". */
  bornAbbr: string;
  /** Shown: before a year of death when the year of birth is not known, «π.», "d.". */
  diedAbbr: string;
  /** Shown: on a spouse's card when their surname at birth was another, «το γένος Χ», "née X". */
  nee(surname: string): string;
  /** Shown: around a nickname, «x», “x”. */
  quote(text: string): string;
};
