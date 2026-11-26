import type { Person } from "@enikakis99/kinship";
import type { ReactNode } from "react";
import { cx } from "../cx";
import type { UnionRecord } from "../family";
import { CHILDREN_SHOWN, DESCENDANT_DEPTH, descendantCount, leafCount, type UnionGroup, unionGroups } from "../layout";
import { type Builder, vars } from "./builder";
import { Ring } from "./icons";

/**
 * The person's children grouped by marriage, and their own children below them. `branching`
 * draws them as a tree; otherwise (narrow screens) they are an indented list.
 */
export function descendants<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  childGroups: UnionGroup<P, U>[],
  branching: boolean,
): ReactNode {
  const { person, family, show, t, links, key } = builder;
  if (childGroups.length === 0) return null;
  return (
    <section className={cx("ft-descendants", branching && "ft-branching")} aria-label={t.descendants}>
      <ul className="ft-unions">
        {childGroups.map((group, i) => {
          const unionKey = key();
          links.push({ type: "focus", to: unionKey });
          const title = group.other
            ? t.childrenWith({ given: show.given(group.other), sex: group.other.sex })
            : childGroups.length > 1
              ? t.otherChildren
              : t.children;
          const married =
            group.union && show.married(group.union) !== undefined ? t.wedding(show.wedding(group.union)) : "";
          const count = t.childCount(group.children.length);
          const leaves = group.children.reduce((sum, child) => sum + leafCount(family, child.id, 1), 0);
          return (
            <li key={group.other?.id ?? "rest"} style={vars({ "--ft-leaves": leaves })}>
              <div className="ft-union-caption">
                <span className="ft-union-dot" data-k={unionKey} aria-hidden>
                  {group.union && <Ring />}
                </span>
                <span className="ft-union-title">
                  {title}
                  <span className="ft-union-meta">{[married, count].filter(Boolean).join(" · ")}</span>
                </span>
              </div>
              {kids(builder, group.children, unionKey, 1, `${person.id}:${i}`)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A list of children, each with their spouses and, a few generations down, their own children. */
function kids<P extends Person, U extends UnionRecord>(
  builder: Builder<P, U>,
  list: P[],
  from: string,
  depth: number,
  listId: string,
): ReactNode {
  const { family, show, t, expanded, links, key, href, avatar, meta, nameLang } = builder;
  const shown = expanded.has(listId) ? list : list.slice(0, CHILDREN_SHOWN);
  return (
    <ul className="ft-kids">
      {shown.map((child) => {
        const avatarKey = key();
        const nodeKey = key();
        links.push({ type: "child", from, to: avatarKey });
        const groups = unionGroups(family, child.id);
        const withChildren = groups.filter((group) => group.children.length);
        const marriages = groups.filter((group) => group.union && group.other);
        let inner: ReactNode = null;
        if (withChildren.length && depth < DESCENDANT_DEPTH) {
          inner =
            withChildren.length === 1 ? (
              kids(builder, withChildren[0].children, avatarKey, depth + 1, `${child.id}:0`)
            ) : (
              <ul className="ft-kids">
                {withChildren.map((group, i) => {
                  const unionKey = key();
                  links.push({ type: "child", from: avatarKey, to: unionKey });
                  return (
                    <li key={group.other?.id ?? "rest"} className="ft-item">
                      <div className="ft-union-caption ft-sub-caption">
                        <span className="ft-union-dot" data-k={unionKey} aria-hidden>
                          {group.union && <Ring />}
                        </span>
                        <span className="ft-union-title">
                          {group.other
                            ? t.with({ given: show.given(group.other), sex: group.other.sex })
                            : t.withUnknown}
                        </span>
                      </div>
                      {kids(builder, group.children, unionKey, depth + 1, `${child.id}:${i}`)}
                    </li>
                  );
                })}
              </ul>
            );
        } else if (withChildren.length) {
          inner = (
            <p className="ft-more">
              <a href={href(child.id)} data-person={child.id}>
                {t.moreDescendants(descendantCount(family, child.id))}
              </a>
            </p>
          );
        }
        return (
          <li key={child.id} className="ft-item" style={vars({ "--ft-leaves": leafCount(family, child.id, depth) })}>
            <div className="ft-node" data-k={nodeKey} data-depth={depth}>
              <a className="ft-chip" href={href(child.id)} data-person={child.id}>
                {avatar(child, avatarKey)}
                <span className="ft-text">
                  <span className="ft-name" lang={nameLang}>
                    {show.name(child)}
                  </span>
                  {meta(child)}
                </span>
              </a>
              {marriages.length > 0 && withChildren.length < 2 && (
                <p className="ft-spouse-line">
                  <Ring />
                  <span className="ft-sr-only">{t.spouse}: </span>
                  {marriages.map((group, i) => (
                    <span key={group.other?.id}>
                      {i > 0 && ", "}
                      {group.other && (
                        <a href={href(group.other.id)} data-person={group.other.id} lang={nameLang}>
                          {show.name(group.other)}
                        </a>
                      )}
                    </span>
                  ))}
                </p>
              )}
            </div>
            {inner}
          </li>
        );
      })}
      {shown.length < list.length && (
        <li className="ft-more">
          <button type="button" data-more={listId}>
            {t.showMore(list.length - shown.length)}
          </button>
        </li>
      )}
    </ul>
  );
}
