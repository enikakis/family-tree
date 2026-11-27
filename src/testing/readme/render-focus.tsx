import type { Sex } from "@enikakis99/family-tree";

// Your people: fields the tree reads by default, and one of your own, `bio`.
type Relative = {
  id: string;
  sex: Sex;
  given: string;
  surname: string;
  born?: number;
  died?: number;
  bio?: string;
};

// At module level, like the data: a new function on every render would redraw the tree.
export function renderFocus(person: Relative) {
  const facts = [
    { term: "Born", year: person.born },
    { term: "Died", year: person.died },
  ].filter((fact) => fact.year !== undefined);
  return (
    <>
      {facts.length > 0 && (
        <dl className="ft-facts">
          {facts.map(({ term, year }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{year}</dd>
            </div>
          ))}
        </dl>
      )}
      {person.bio && <p className="ft-bio">{person.bio}</p>}
    </>
  );
}
