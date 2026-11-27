import type { GedcomPerson } from "@enikakis99/kinship/gedcom";
import type { ReactElement } from "react";
import { factLine, type RelationView } from "./family";
import type { Lang } from "./logic";
import type { DemoTexts } from "./texts";

type Props = {
  person: GedcomPerson;
  /** The name of the person to compare with. */
  compareName: string;
  relation: RelationView;
  lang: Lang;
  texts: DemoTexts;
  /** Set when the card's person is not the one compared with. */
  onCompare: (() => void) | null;
};

/** The content of the person's card: birth and death, then how they are related to the compared one. */
export function FocusCard({ person, compareName, relation, lang, texts: t, onCompare }: Props): ReactElement {
  const rows = [
    { term: t.born, line: factLine(person.born, person.birthPlace) },
    { term: t.died, line: factLine(person.died, person.deathPlace) },
  ].filter((row) => row.line !== null);
  return (
    <>
      {rows.length === 0 ? null : (
        <dl className="ft-facts">
          {rows.map(({ term, line }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{line}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="relation">
        <h3>{t.relationTo(compareName)}</h3>
        {relation.kind === "same" ? <p>{t.samePerson}</p> : null}
        {relation.kind === "none" ? <p lang={lang}>{t.unrelated}</p> : null}
        {relation.kind === "related" ? (
          <>
            <p className="relation-main" lang={lang}>
              {relation.summary}
            </p>
            {relation.degree === null ? null : (
              <p className="relation-degree" lang={lang}>
                {relation.degree}
              </p>
            )}
            {relation.also.length === 0 ? null : (
              <p className="relation-also" lang={lang}>
                {t.also}: {relation.also.join(", ")}
              </p>
            )}
          </>
        ) : null}
        {onCompare === null ? null : (
          <button type="button" className="relation-button" onClick={onCompare}>
            {t.compareWithThis}
          </button>
        )}
      </div>
    </>
  );
}
