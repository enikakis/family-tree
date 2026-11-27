import type { Person } from "@enikakis99/kinship";
import { type MouseEvent, type ReactElement, type ReactNode, useId, useMemo, useRef, useState } from "react";
import { cx } from "../cx";
import { createDisplay, type PersonFields, type UnionFields } from "../display";
import { createFamily, type FamilyInput, type UnionRecord } from "../family";
import type { FamilyTreeLocale } from "../locale";
import { en } from "../locales/en";
import { buildTree } from "./build";
import { drawConnectors } from "./connectors";
import { useBrowserLayoutEffect } from "./effect";
import { openGliding, transitionNames, useFocusRevealed, useMoveAfterOpen } from "./moving";

/**
 * The props of `FamilyTree`.
 *
 * Keep `data`, `href`, `locale`, `person`, `union` and `renderFocus` the same between renders:
 * define them at module level, or make them with `useMemo` and `useCallback`. New ones on every
 * render of your component make the tree index the family again (`data`, `person`, `union`) and
 * redraw its cards and lines each time.
 */
export type FamilyTreeProps<P extends Person, U extends UnionRecord = UnionRecord> = {
  /** Your people, parent links and marriages, in kinship's shape. */
  data: FamilyInput<P, U>;
  /**
   * The id of the person in the middle. An id that is not in `data` draws an empty tree. When it
   * changes, the tree moves: it scrolls to the person, with their parents in view, and their name
   * takes the focus. Not on the first drawing, so keep the same tree mounted from one person to
   * the next.
   */
  focus: string;
  /**
   * Every person is a real link to this address, so new tabs and the back button work. Keep the
   * same function between renders: a new one redraws the tree.
   */
  href: (id: string) => string;
  /**
   * Called on a plain click on a person (modified clicks follow the link); without it, links just
   * navigate. Where the browser has view transitions and the reader has not asked for less motion,
   * it is called inside one, a frame after the click, and the avatars glide to their new places
   * when `focus` changes right then: set it in your own state, not through a router's transition or
   * anything else that settles later. Whatever it returns is ignored.
   */
  onOpen?: (id: string) => void;
  /**
   * The tree's texts. Default: English. Keep the same object between renders: a new one redraws
   * the tree.
   */
  locale?: FamilyTreeLocale;
  /**
   * Readers for your person shape (name, years, photo…). Keep the same object between renders: a
   * new one redraws the tree, and new readers index the family again.
   */
  person?: PersonFields<P>;
  /**
   * Readers for your union shape (the wedding). Keep the same object between renders: a new one
   * redraws the tree, and new readers index the family again.
   */
  union?: UnionFields<U>;
  /**
   * Your own content in the person's card: dates and places, a life story, buttons (the classes
   * `ft-facts`, for a `dl`, and `ft-bio` are styled for it). Keep the same function between
   * renders: a new one redraws the tree.
   */
  renderFocus?: (person: P) => ReactNode;
  /** `lang` on names, when they are in another language than the texts. */
  nameLang?: string;
  /** Light or dark; omitted, it follows the system. */
  theme?: "light" | "dark";
  /** Classes added to the root element. */
  className?: string;
};

/**
 * One person's family as a tree you scroll rather than pan: the person in the middle with their
 * spouses, ancestors above, siblings beside and descendants below.
 *
 * The cards are plain HTML (headings, lists, real links). The tree needs its width, so it is drawn
 * in the browser; on the server it renders its empty, labelled region.
 */
export function FamilyTree<P extends Person, U extends UnionRecord = UnionRecord>({
  data,
  focus,
  href,
  onOpen,
  locale = en,
  person: personFields,
  union: unionFields,
  renderFocus,
  nameLang,
  theme,
  className,
}: FamilyTreeProps<P, U>): ReactElement {
  const treeRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const nameId = useId();
  // The usable width in rem decides how many generations of ancestors fit.
  const [width, setWidth] = useState<number | null>(null);
  // Lists of children opened with «show more».
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());

  // The family is indexed again only when the data or the readers it uses change.
  const readName = personFields?.name;
  const readGiven = personFields?.given;
  const readSurname = personFields?.surname;
  const readBorn = personFields?.born;
  const readMarried = unionFields?.married;
  const family = useMemo(() => {
    // Names, birth years and marriage years read the same in every language.
    const read = createDisplay<P, U>(
      en,
      { name: readName, given: readGiven, surname: readSurname, born: readBorn },
      { married: readMarried },
    );
    return createFamily(data, { name: read.name, born: read.born, married: read.married });
  }, [data, readName, readGiven, readSurname, readBorn, readMarried]);
  const show = useMemo(() => createDisplay(locale, personFields, unionFields), [locale, personFields, unionFields]);
  // Each person keeps one view-transition name in this tree, so their avatar glides when it moves.
  const people = data.people;
  const transitionName = useMemo(() => transitionNames(nameId, people), [nameId, people]);

  const person = family.byId.get(focus);
  const built = useMemo(
    () =>
      person && width !== null
        ? buildTree({
            person,
            family,
            show,
            locale,
            href,
            width,
            expanded,
            nameLang,
            renderFocus,
            nameId,
            transitionName,
          })
        : null,
    [person, family, show, locale, href, width, expanded, nameLang, renderFocus, nameId, transitionName],
  );

  // Measure the width, and follow it where the browser can (jsdom, in an app's tests, cannot).
  useBrowserLayoutEffect(() => {
    const element = treeRef.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element);
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const inner = element.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
      // Rounded down to a quarter rem, so small changes (a scrollbar) do not rebuild the tree.
      const next = Math.floor(inner / rem / 0.25) * 0.25;
      if (Number.isFinite(next)) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Draw the lines and the generation labels after every change, and again when the tree is
  // resized (where the browser can tell) or the fonts arrive (they change the cards' sizes).
  useBrowserLayoutEffect(() => {
    const element = treeRef.current;
    const svg = svgRef.current;
    const labels = labelsRef.current;
    if (!built || !element || !svg || !labels) return;
    let live = true;
    const draw = () => {
      if (live && element.isConnected) drawConnectors(element, svg, labels, built.links, built.branching, locale);
    };
    draw();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(draw) : undefined;
    observer?.observe(element);
    // Once more when the fonts arrive, unless they are all in (drawing has laid the tree out, so
    // any font it needs has started loading by now).
    if (document.fonts && document.fonts.status !== "loaded") void document.fonts.ready.then(draw);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [built, locale]);

  // After moving to another person, their parents in view and their name focused; after «show
  // more», the first child it revealed focused.
  useMoveAfterOpen(treeRef, focus, built);
  const revealFrom = useFocusRevealed(built);

  // Every link to a person opens them here; modified clicks (new tabs and windows) follow the link.
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const root = event.currentTarget;
    const target = event.target as Element;
    const more = target.closest<HTMLElement>("[data-more]");
    if (more && root.contains(more)) {
      const list = more.dataset.more!;
      revealFrom(more);
      setExpanded((current) => new Set(current).add(list));
      return;
    }
    const link = target.closest<HTMLAnchorElement>("a[data-person]");
    if (!onOpen || !link || !root.contains(link)) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    openGliding(onOpen, link.dataset.person!);
  };

  return (
    // The clicks come from the links and buttons inside, which the keyboard reaches on its own.
    // biome-ignore lint/a11y/noStaticElementInteractions: delegated clicks of keyboard-accessible links and buttons
    // biome-ignore lint/a11y/useKeyWithClickEvents: delegated clicks of keyboard-accessible links and buttons
    <div className={cx("ft-root", className)} lang={locale.lang} data-ft-theme={theme} onClick={onClick}>
      {/* biome-ignore lint/a11y/useSemanticElements: an explicit region, as on the site; the tree's parts are its sections */}
      <div
        ref={treeRef}
        className="ft-tree"
        role="region"
        aria-label={locale.treeOf(person ? show.name(person) : focus)}
      >
        <div ref={labelsRef} className="ft-labels" aria-hidden />
        <svg ref={svgRef} className="ft-links" aria-hidden />
        {built?.content}
      </div>
    </div>
  );
}
