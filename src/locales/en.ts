import type { FamilyTreeLocale } from "../locale";

export type { FamilyTreeLocale };

/** 2nd, 3rd, 4th, 11th… */
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** The tree's texts in English. */
export const en: FamilyTreeLocale = {
  lang: "en",
  treeOf: (name) => `Family tree: ${name}`,
  ancestors: "Ancestors",
  parentsOf: (name) => `${name}, parents:`,
  moreAncestors: "(more ancestors are known)",
  moreAncestorsShort: "Ancestors",
  siblings: "Siblings",
  olderSiblings: "Older",
  youngerSiblings: "Younger",
  halfSibling: "half",
  spouse: "Spouse",
  spouses: "Spouses",
  wedding: (date) => `married ${date}`,
  descendants: "Children and descendants",
  children: "Children",
  otherChildren: "Other children",
  childrenWith: (other) => `Children with ${other.given}`,
  with: (other) => `With ${other.given}`,
  withUnknown: "With an unknown parent",
  childCount: (count) => (count === 1 ? "1 child" : `${count} children`),
  moreDescendants: (count) => (count === 1 ? "+ 1 descendant · see" : `+ ${count} descendants · see`),
  showMore: (count) => `Show ${count} more`,
  noRelatives: "No relatives have been recorded yet.",
  generationUp: (n) => ["Parents", "Grandparents", "Great-grandparents"][n - 1] ?? `${nth(n - 2)} great-grandparents`,
  generationUpShort: (n) => ["Parents", "Grandpar.", "Gt-grandpar."][n - 1] ?? `${nth(n - 2)} gt-gp.`,
  generationDown: (n) =>
    ["Children", "Grandchildren", "Great-grandchildren"][n - 1] ?? `${nth(n - 2)} great-grandchildren`,
  generationDownShort: (n) => ["Children", "Grandch.", "Gt-grandch."][n - 1] ?? `${nth(n - 2)} gt-gc.`,
  bornAbbr: "b.",
  diedAbbr: "d.",
  nee: (surname) => `née ${surname}`,
  quote: (text) => `“${text}”`,
};
