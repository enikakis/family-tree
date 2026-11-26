import type { Person } from "@enikakis99/kinship";
import type { ReactNode } from "react";
import { cx } from "../cx";
import type { UnionRecord } from "../family";
import { type AncestorCouple, EMPTY_WEIGHT, leafWeight, type Pedigree, pickAncestors } from "../layout";
import { type Builder, SplitYears, vars } from "./builder";
import { ChevronUp } from "./icons";

/**
 * The ancestors above the person: a pedigree that widens upwards, with as many generations as
 * the width allows. `focusKey` is the person's avatar, where the parents' line ends.
 */
export function ancestors<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  focusKey: string,
): ReactNode {
  const { family, person, width, t } = builder;
  const pedigree = pickAncestors(family, person.id, width);
  if (!pedigree) return null;
  return (
    <section className="ft-ancestors" aria-label={t.ancestors}>
      <ul className="ft-row">
        <li className="ft-slot">{couple(builder, pedigree.root, focusKey, pedigree)}</li>
      </ul>
    </section>
  );
}

/** A pair of parents, and above them their own parents, as far as the pedigree goes. */
function couple<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  c: AncestorCouple<P>,
  below: string,
  tree: Pedigree<P>,
): ReactNode {
  const { family, show, t, links, key, href, avatar, nameLang } = builder;
  const { mode, colWidth } = tree.modes[c.gen];
  const coupleKey = key();
  links.push({ type: "down", from: coupleKey, to: below, trunk: c.gen === 1 });
  const child = family.byId.get(c.childId)!;
  const parents = c.persons.map((parent, i) => {
    const avatarKey = key();
    // On the top row, a parent whose own parents did not fit gets a mark: opening them moves the
    // tree up to them. Above the card it hangs from a dotted line; in a narrow card of given names
    // only, the two parents are stacked, so the mark sits on top of the name instead.
    const more = !c.ups[i] && c.gen === tree.top && family.parents(parent.id).length > 0;
    if (more && mode !== "mini") links.push({ type: "stub", from: avatarKey });
    const parentYears = show.years(parent);
    const parentNick = show.nickname(parent);
    const surname = show.surname(parent);
    return {
      avatarKey,
      node: (
        <a
          key={parent.id}
          className="ft-parent"
          href={href(parent.id)}
          data-person={parent.id}
          data-k={mode === "mini" ? avatarKey : undefined}
        >
          {mode !== "mini" && avatar(parent, avatarKey)}
          <span className="ft-given" lang={nameLang}>
            {show.given(parent)}
          </span>
          {more && (
            <span className="ft-more-ancestors" aria-hidden>
              <ChevronUp />
              {mode === "full" && <span>{t.moreAncestorsShort}</span>}
            </span>
          )}
          {mode !== "mini" && surname && (
            <span className="ft-surname" lang={nameLang}>
              {surname}
            </span>
          )}
          {mode === "full" && colWidth >= 8.25 && parentNick && (
            <span className="ft-nick" lang={nameLang}>
              {parentNick}
            </span>
          )}
          {mode !== "mini" && parentYears && (
            <span className="ft-years">
              <SplitYears text={parentYears} />
            </span>
          )}
          {more && <span className="ft-sr-only"> {t.moreAncestors}</span>}
        </a>
      ),
    };
  });

  let above: ReactNode = null;
  if (c.ups.some(Boolean)) {
    const weights = c.ups.map((up) => (up ? leafWeight(up) : EMPTY_WEIGHT));
    above = (
      <ul
        className="ft-row"
        // A parent without known parents leaves their share of the row empty.
        style={vars({
          "--ft-pad-l": c.ups[0] ? 0 : weights[0],
          "--ft-pad-r": c.ups.length > 1 && !c.ups[1] ? weights[1] : 0,
        })}
      >
        {c.ups.map((up, i) =>
          up ? (
            <li key={up.childId} className="ft-slot" style={vars({ "--ft-w": weights[i] })}>
              {couple(builder, up, parents[i].avatarKey, tree)}
            </li>
          ) : null,
        )}
      </ul>
    );
  }

  return (
    <>
      <div
        className={cx("ft-couple", mode === "mid" && "ft-mid", mode === "mini" && "ft-mini")}
        data-k={coupleKey}
        data-gen={c.gen}
        style={vars({ "--ft-col-w": `${colWidth}rem` })}
      >
        <span className="ft-sr-only">{t.parentsOf(show.name(child))} </span>
        {parents.map((parent) => parent.node)}
      </div>
      {above}
    </>
  );
}
