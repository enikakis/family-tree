import type { Sex } from "@enikakis99/family-tree";

// Your people: fields the tree reads by default, the places as kinship's `fromGedcom` gives them,
// and one of your own, `bio`.
type Relative = {
  id: string;
  sex: Sex;
  given: string;
  surname: string;
  born?: number;
  died?: number;
  birthPlace?: string;
  deathPlace?: string;
  bio?: string;
};

/** The year and the place, as far as they are known: "1920, Patras". */
const when = (year?: number, place?: string) => [year, place].filter((part) => part !== undefined).join(", ");

// At module level, like the data: a new function on every render would redraw the tree.
export function renderFocus(person: Relative) {
  const facts = [
    { term: "Born", text: when(person.born, person.birthPlace) },
    { term: "Died", text: when(person.died, person.deathPlace) },
  ].filter((fact) => fact.text !== "");
  // Nothing to show: null, not an empty fragment, so the spouses keep the card's whole width.
  if (facts.length === 0 && !person.bio) return null;
  return (
    <>
      {facts.length > 0 && (
        <dl className="ft-facts">
          {facts.map(({ term, text }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      {person.bio && <p className="ft-bio">{person.bio}</p>}
    </>
  );
}
