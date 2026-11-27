import type { Person } from "@enikakis99/kinship";
import type { CSSProperties, ReactNode } from "react";
import { cx } from "../cx";
import type { Display } from "../display";
import type { Family, UnionRecord } from "../family";
import type { FamilyTreeLocale } from "../locale";
import { AvatarFace } from "./avatar";

/** Typed CSS custom properties for a `style` prop (`{ "--ft-w": 2 }`). */
export const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** A line to draw between two cards, found by their `data-k` keys (see `connectors.ts`). */
export type Link =
  | { type: "down"; from: string; to: string; trunk: boolean }
  | { type: "stub"; from: string }
  | { type: "sibling"; to: string; side: "left" | "right"; half: boolean }
  | { type: "focus"; to: string }
  | { type: "child"; from: string; to: string };

/** What one person's tree is built from: the props, as `FamilyTree` has read them, and the width. */
export type BuildInput<P extends Person, U extends UnionRecord> = {
  /** The person in the middle. */
  person: P;
  family: Family<P, U>;
  /** How people and unions read on the cards. */
  show: Display<P, U>;
  /** The tree's texts. */
  locale: FamilyTreeLocale;
  /** Every person's address, from the `href` prop. */
  href: (id: string) => string;
  /** The usable width in rem. */
  width: number;
  /** Lists of children opened with «show more». */
  expanded: ReadonlySet<string>;
  /** `lang` on names, when they are in another language than the texts. */
  nameLang: string | undefined;
  /** The app's content in the person's card. */
  renderFocus: ((person: P) => ReactNode) | undefined;
  /** The id of the person's name heading, unique on the page (from `useId`). */
  nameId: string;
  /** A person's view-transition name, unique on the page, or undefined for someone not in the data. */
  transitionName: (id: string) => string | undefined;
};

/**
 * What every part of the tree shares while it is built: the lines collected so far, unique keys
 * for the cards they join, and the small pieces each card is made of.
 */
export function createBuilder<P extends Person, U extends UnionRecord>(input: BuildInput<P, U>) {
  const { show } = input;
  const links: Link[] = [];
  let sequence = 0;
  // Each person's first avatar glides to its new place when the tree moves to another person. The
  // person in the middle is named on their own avatar, so nowhere else.
  const named = new Set<string>([input.person.id]);
  const firstTransition = (id: string) => {
    if (named.has(id)) return undefined;
    named.add(id);
    return input.transitionName(id);
  };

  return {
    ...input,
    /** The tree's texts. */
    t: input.locale,
    /** The lines to draw, in page order. */
    links,
    /** A new key for a card's `data-k`, unique within this build. */
    key: () => `k${++sequence}`,
    /**
     * A person's photo or initials in a round frame; `dataKey` is where lines to the person end.
     * `transition` is its view-transition name; without it, the person's first avatar gets theirs.
     */
    avatar: (someone: P, dataKey: string, className?: string, transition?: string) => {
      const name = transition ?? firstTransition(someone.id);
      return (
        <span
          className={cx("ft-avatar", show.living(someone) && "ft-living", className)}
          data-k={dataKey}
          aria-hidden
          // The class lets the stylesheet time the avatars' glide without touching the app's own view transitions.
          style={name ? { viewTransitionName: name, viewTransitionClass: "ft-person" } : undefined}
        >
          <AvatarFace photo={show.photo(someone)} initials={show.initials(someone)} />
        </span>
      );
    },
    /** The years and the nickname under a name, or nothing when neither is known. */
    meta: (someone: P) => {
      const parts = [show.years(someone), show.nickname(someone)].filter(Boolean);
      return parts.length ? <span className="ft-meta">{parts.join(" · ")}</span> : null;
    },
  };
}

/** The builder of one tree, as `createBuilder` makes it. */
export type Builder<P extends Person, U extends UnionRecord> = ReturnType<typeof createBuilder<P, U>>;

/** The years in two halves that do not break, so narrow cards wrap after the dash. */
export function SplitYears({ text }: { text: string }) {
  const dash = text.indexOf("–");
  if (dash < 0) return <span>{text}</span>;
  return (
    <>
      <span>{text.slice(0, dash + 1)}</span>
      <span>{text.slice(dash + 1)}</span>
    </>
  );
}
