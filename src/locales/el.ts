import type { Sex } from "@enikakis99/kinship";
import type { FamilyTreeLocale } from "../locale";

export type { FamilyTreeLocale };

/**
 * A given name with the Greek article, as after «με»: «τον Παύλο», «τη Μαρία», «την Άννα».
 * A name of unknown sex is kept as it is.
 */
function nameAfterWith(given: string, sex: Sex): string {
  if (sex === "male") {
    const accusative = given
      .replace(/ος$/, "ο")
      .replace(/ός$/, "ό")
      .replace(/ης$/, "η")
      .replace(/ής$/, "ή")
      .replace(/ας$/, "α")
      .replace(/άς$/, "ά");
    return `τον ${accusative}`;
  }
  if (sex === "female") {
    // «την» before vowels and κ, π, τ, ξ, ψ, γκ, μπ, ντ; «τη» otherwise.
    const keepsN = /^([αάεέηήιίοόυύωώ]|[κπτξψ]|γκ|μπ|ντ)/i.test(given);
    return `${keepsN ? "την" : "τη"} ${given}`;
  }
  return given;
}

/** The tree's texts in Greek. */
export const el: FamilyTreeLocale = {
  lang: "el",
  treeOf: (name) => `Γενεαλογικό δέντρο: ${name}`,
  ancestors: "Πρόγονοι",
  parentsOf: (name) => `${name}, οι γονείς:`,
  moreAncestors: "(υπάρχουν κι άλλοι πρόγονοι)",
  moreAncestorsShort: "Πρόγονοι",
  siblings: "Αδέρφια",
  olderSiblings: "Μεγαλύτερα",
  youngerSiblings: "Μικρότερα",
  halfSibling: "ετεροθαλής",
  spouse: "Σύζυγος",
  spouses: "Σύζυγοι",
  wedding: (date) => `γάμος ${date}`,
  descendants: "Παιδιά και απόγονοι",
  children: "Παιδιά",
  otherChildren: "Άλλα παιδιά",
  childrenWith: (other) => `Παιδιά με ${nameAfterWith(other.given, other.sex)}`,
  with: (other) => `Με ${nameAfterWith(other.given, other.sex)}`,
  withUnknown: "Με άγνωστο γονέα",
  childCount: (count) => (count === 1 ? "1 παιδί" : `${count} παιδιά`),
  moreDescendants: (count) => (count === 1 ? "+ 1 απόγονος · δείτε" : `+ ${count} απόγονοι · δείτε`),
  showMore: (count) => `Εμφάνιση ακόμη ${count}`,
  noRelatives: "Δεν έχουν καταγραφεί ακόμη συγγενείς.",
  generationUp: (n) =>
    ["Γονείς", "Παππούδες", "Προπαππούδες"][n - 1] ??
    (n <= 5 ? `Προ-${"προ-".repeat(n - 4)}προπαππούδες` : `Πρόγονοι ${n}ης γενιάς`),
  generationUpShort: (n) => ["Γονείς", "Παππούδες", "Προπαππ.", "Προ-προπ."][n - 1] ?? `${n}η γενιά`,
  generationDown: (n) => ["Παιδιά", "Εγγόνια", "Δισέγγονα", "Τρισέγγονα"][n - 1] ?? `Απόγονοι ${n}ης γενιάς`,
  generationDownShort: (n) => ["Παιδιά", "Εγγόνια", "Δισέγγ.", "Τρισέγγ."][n - 1] ?? `${n}η γενιά`,
  bornAbbr: "γ.",
  diedAbbr: "π.",
  nee: (surname) => `το γένος ${surname}`,
  quote: (text) => `«${text}»`,
};
