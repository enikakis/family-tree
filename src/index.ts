// The package's root entry: the component and the types its props are made of.
// The plain layout functions are in `./layout`, the texts in `./locales/el` and `./locales/en`.

export type { Person, Sex } from "@enikakis99/kinship";
export type { PersonFields, UnionFields } from "./display";
export type { FamilyInput, UnionRecord } from "./family";
export type { FamilyTreeLocale } from "./locale";
export { FamilyTree, type FamilyTreeProps } from "./tree/FamilyTree";
