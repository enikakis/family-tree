import type { Person } from "@enikakis99/kinship";
import type { ReactNode } from "react";
import { cx } from "../cx";
import type { UnionRecord } from "../family";
import { type Sibling, siblingsOf } from "../layout";
import type { Builder } from "./builder";

/**
 * The siblings, branching off the parents' trunk: the older ones on the left, the younger on the
 * right, followed by those whose order is unknown. The sides are called «older» and «younger»
 * only when there are siblings on both, and the right one only when everyone's order there is known.
 */
export function siblings<P extends Person, U extends UnionRecord>(builder: Builder<P, U>): ReactNode {
  const { family, person, t } = builder;
  const { older, younger, unknown } = siblingsOf(family, person.id);
  const right = [...younger, ...unknown];
  if (older.length === 0 && right.length === 0) return null;
  const leftCaption = right.length > 0 ? t.olderSiblings : t.siblings;
  const rightCaption = older.length > 0 && unknown.length === 0 ? t.youngerSiblings : t.siblings;
  return (
    <section className="ft-siblings" aria-label={t.siblings}>
      {older.length > 0 && (
        <div className="ft-caption ft-caption-left" aria-hidden>
          {leftCaption}
        </div>
      )}
      {right.length > 0 && (
        <div className="ft-caption ft-caption-right" aria-hidden>
          {rightCaption}
        </div>
      )}
      <ul>
        {older.map((entry) => sibling(builder, entry, "left"))}
        {right.map((entry) => sibling(builder, entry, "right"))}
      </ul>
    </section>
  );
}

/** One brother or sister: a chip whose avatar the branch line ends at. */
function sibling<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  entry: Sibling<P>,
  side: "left" | "right",
): ReactNode {
  const { show, t, links, key, href, avatar, nameLang } = builder;
  const avatarKey = key();
  links.push({ type: "sibling", to: avatarKey, side, half: entry.half });
  const years = show.years(entry.person);
  return (
    <li key={entry.person.id} className={side === "left" ? "ft-left" : "ft-right"}>
      <a className="ft-chip" href={href(entry.person.id)} data-person={entry.person.id}>
        {avatar(entry.person, avatarKey)}
        <span className="ft-text">
          <span className="ft-name" lang={nameLang}>
            {show.name(entry.person)}
          </span>
          {years && <span className={cx("ft-meta", "ft-nowrap")}>{years}</span>}
          {entry.half && <span className="ft-tag">{t.halfSibling}</span>}
        </span>
      </a>
    </li>
  );
}
