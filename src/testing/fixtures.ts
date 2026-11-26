import type { Sex } from "@enikakis99/kinship";
import { createFamily, type Family, type FamilyInput } from "../family";

/** The people in the test trees: fictional, with the surname «Παπαδόπουλος». */
export type TestPerson = { id: string; sex: Sex; given: string; surname: string; born?: number };

/** A marriage in the test trees, with its year when known. */
export type TestUnion = { a: string; b: string; married?: number };

export const person = (id: string, given: string, sex: Sex, born?: number): TestPerson => ({
  id,
  sex,
  given,
  surname: "Παπαδόπουλος",
  ...(born === undefined ? {} : { born }),
});

/*
 * yiannis 1862 + sofia 1866                     nikolaos 1860 + anastasia 1864
 *              │                                              │
 *    ┌─────────┴────────────┐                                 │
 * antonis 1888           manolis 1890 ═══════ 1914 ════════ eleni 1895
 *    ╠═ 1912 ═ froso 1890                       │
 *    ║    └─ vasilis 1915         ┌─────────────┴───────────────────┐
 *    ╚═ 1920 ═ argyro 1897     giorgis 1920 ═ 1948 ═ maria 1925   kostas 1923
 *         └─ chrysa 1922                       │
 *                                    ┌─────────┴───────┐
 *                                  nikos 1952         anna 1955
 *                                    │
 *                                 grandson 1982
 *
 * `+` joins parents with no marriage recorded, `═ year ═` a marriage. Four generations up from nikos;
 * antonis has two wives, so vasilis and chrysa are half-siblings. Maria's parents and the grandson's
 * mother are not recorded. The grandson is named Μανώλης, after his great-grandfather.
 */
export const input: FamilyInput<TestPerson, TestUnion> = {
  people: [
    person("yiannis", "Γιάννης", "male", 1862),
    person("sofia", "Σοφία", "female", 1866),
    person("nikolaos", "Νικόλαος", "male", 1860),
    person("anastasia", "Αναστασία", "female", 1864),
    person("manolis", "Μανώλης", "male", 1890),
    person("eleni", "Ελένη", "female", 1895),
    person("antonis", "Αντώνης", "male", 1888),
    person("froso", "Φρόσω", "female", 1890),
    person("argyro", "Αργυρώ", "female", 1897),
    person("vasilis", "Βασίλης", "male", 1915),
    person("chrysa", "Χρυσάνθη", "female", 1922),
    person("kostas", "Κώστας", "male", 1923),
    person("giorgis", "Γιώργης", "male", 1920),
    person("maria", "Μαρία", "female", 1925),
    person("nikos", "Νίκος", "male", 1952),
    person("anna", "Άννα", "female", 1955),
    person("grandson", "Μανώλης", "male", 1982),
  ],
  parents: [
    ["yiannis", "manolis"],
    ["sofia", "manolis"],
    ["yiannis", "antonis"],
    ["sofia", "antonis"],
    ["nikolaos", "eleni"],
    ["anastasia", "eleni"],
    ["eleni", "giorgis"],
    ["manolis", "giorgis"],
    ["manolis", "kostas"],
    ["eleni", "kostas"],
    ["giorgis", "nikos"],
    ["maria", "nikos"],
    ["giorgis", "anna"],
    ["maria", "anna"],
    ["nikos", "grandson"],
    ["antonis", "vasilis"],
    ["froso", "vasilis"],
    ["antonis", "chrysa"],
    ["argyro", "chrysa"],
  ],
  unions: [
    { a: "manolis", b: "eleni", married: 1914 },
    { a: "giorgis", b: "maria", married: 1948 },
    { a: "antonis", b: "argyro", married: 1920 },
    { a: "antonis", b: "froso", married: 1912 },
  ],
};

/** The family above, as `createFamily` indexes it. */
export const family: Family<TestPerson, TestUnion> = createFamily(input);
