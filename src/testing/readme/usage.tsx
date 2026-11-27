import { FamilyTree } from "@enikakis99/family-tree";
import { en } from "@enikakis99/family-tree/locales/en";
import "@enikakis99/family-tree/style.css";
import { useState } from "react";

// Outside the component, so the tree gets the same data and functions on every render.
const family = {
  people: [
    { id: "petros", sex: "male", given: "Petros", surname: "Papadopoulos", born: 1890, died: 1962 },
    { id: "sofia", sex: "female", given: "Sofia", surname: "Papadopoulou", born: 1895, died: 1971 },
    { id: "nikos", sex: "male", given: "Nikos", surname: "Papadopoulos", born: 1920, died: 1998 },
    { id: "maria", sex: "female", given: "Maria", surname: "Papadopoulou", born: 1925, died: 2010 },
    { id: "eleni", sex: "female", given: "Eleni", surname: "Papadopoulou", born: 1950 },
    { id: "pavlos", sex: "male", given: "Pavlos", surname: "Papadopoulos", born: 1953 },
    { id: "katerina", sex: "female", given: "Katerina", surname: "Papadopoulou", born: 1956 },
  ],
  parents: [
    ["petros", "nikos"], // [parent, child]
    ["sofia", "nikos"],
    ["nikos", "eleni"],
    ["maria", "eleni"],
    ["nikos", "pavlos"],
    ["maria", "pavlos"],
  ],
  unions: [
    { a: "petros", b: "sofia" },
    { a: "nikos", b: "maria", married: 1948, place: "Patras" },
    { a: "pavlos", b: "katerina", married: 1979 },
  ],
} as const;

const href = (id: string) => `#${id}`;

export function App() {
  const [focus, setFocus] = useState("pavlos");
  return <FamilyTree data={family} focus={focus} href={href} onOpen={setFocus} locale={en} />;
}
