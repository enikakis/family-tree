import { type FamilyInput, FamilyTree, type PersonFields, type Sex } from "@enikakis99/family-tree";

// Your people, as your database or API gives them.
type Relative = {
  id: string;
  sex: Sex;
  firstName: string;
  lastName: string;
  birthYear: number;
  deathYear?: number;
  image?: string;
};

// Outside the component, like the data: new readers on every render would index the family again.
export const readers: PersonFields<Relative> = {
  given: (person) => person.firstName,
  surname: (person) => person.lastName,
  born: (person) => person.birthYear,
  died: (person) => person.deathYear,
  photo: (person) => person.image,
};

const href = (id: string) => `/people/${encodeURIComponent(id)}`;

type Props = { data: FamilyInput<Relative>; focus: string; onOpen: (id: string) => void };

export function RelativesTree({ data, focus, onOpen }: Props) {
  return <FamilyTree data={data} focus={focus} href={href} onOpen={onOpen} person={readers} />;
}
