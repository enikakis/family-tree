import type { Person } from "@enikakis99/kinship";
import type { ReactNode } from "react";
import type { UnionRecord } from "../family";
import type { UnionGroup } from "../layout";
import type { Builder } from "./builder";
import { Ring } from "./icons";

/** Whether React would draw something for a node (it draws nothing for these). */
const drawn = (node: ReactNode) => node !== null && node !== undefined && typeof node !== "boolean" && node !== "";

/**
 * The person in the middle of the tree: avatar, name, nickname and years, then the app's own
 * content (`renderFocus`) and the spouses, each with the wedding. `groups` are the person's
 * children by other parent; the marriages among them give the spouses.
 */
export function focusCard<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  focusKey: string,
  groups: UnionGroup<P, U>[],
): ReactNode {
  const { person, family, show, t, key, href, avatar, nameLang, renderFocus, nameId, transitionName } = builder;
  const spouses = groups.filter((group) => group.union !== null && group.other !== null);
  const lonely =
    family.parents(person.id).length === 0 && spouses.length === 0 && family.children(person.id).length === 0;
  const nickname = show.nickname(person);
  const years = show.years(person);
  const own = renderFocus?.(person);

  return (
    <section className="ft-focus" data-focus aria-labelledby={nameId}>
      {avatar(person, focusKey, "ft-focus-avatar", transitionName(person.id))}
      <h2 id={nameId} className="ft-focus-name" lang={nameLang} tabIndex={-1} data-focus-name>
        {show.name(person)}
      </h2>
      {nickname && (
        <p className="ft-focus-nick" lang={nameLang}>
          {nickname}
        </p>
      )}
      {years && <p className="ft-focus-years">{years}</p>}
      {(drawn(own) || spouses.length > 0) && (
        <div className="ft-focus-body">
          {drawn(own) && <div>{own}</div>}
          {spouses.length > 0 && (
            <div className="ft-spouses">
              <h3 className="ft-small-heading">{spouses.length > 1 ? t.spouses : t.spouse}</h3>
              <ul>
                {spouses.map((group) => {
                  const spouse = group.other!;
                  const wedding = show.wedding(group.union!);
                  const about = [show.nee(spouse), show.years(spouse)].filter(Boolean);
                  return (
                    <li key={spouse.id}>
                      <a className="ft-chip" href={href(spouse.id)} data-person={spouse.id}>
                        {avatar(spouse, key())}
                        <span className="ft-text">
                          <span className="ft-name" lang={nameLang}>
                            {show.name(spouse)}
                          </span>
                          {about.length > 0 && <span className="ft-meta">{about.join(" · ")}</span>}
                          {wedding && (
                            <span className="ft-meta">
                              <Ring /> {t.wedding(wedding)}
                            </span>
                          )}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
      {lonely && <p className="ft-none">{t.noRelatives}</p>}
    </section>
  );
}
