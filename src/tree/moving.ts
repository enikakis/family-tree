import { type RefObject, useRef } from "react";
import { flushSync } from "react-dom";
import { useBrowserLayoutEffect } from "./effect";

/*
 * Moving between people: the avatars glide to their new places, the page scrolls so the new
 * person's parents stay in view, and keyboard focus follows.
 */

/**
 * Text made safe inside a CSS identifier, after a prefix: ASCII letters, digits and `_` stay, and
 * every other character becomes its code point in hex between hyphens (`:r1:` → `-3a-r1-3a-`), so
 * different texts stay different. For `useId`'s ids, whose form changes between React versions.
 */
export function identifierPart(text: string): string {
  return text.replace(/[^A-Za-z0-9_]/gu, (character) => `-${character.codePointAt(0)!.toString(16)}-`);
}

/**
 * The view-transition names of one tree's people, `ft-<tree>-p<position in people>`: unique on
 * the page (`treeId` comes from `useId`), and never built from a person's id, which may be any
 * text. An id listed twice takes its last position, as kinship keeps the last person.
 */
export function transitionNames(treeId: string, people: readonly { id: string }[]): (id: string) => string | undefined {
  const tree = identifierPart(treeId);
  const positions = new Map(people.map((person, position) => [person.id, position]));
  return (id) => {
    const position = positions.get(id);
    return position === undefined ? undefined : `ft-${tree}-p${position}`;
  };
}

/**
 * Opens someone through the app's `onOpen`, inside a view transition where the browser has them
 * and the reader has not asked for less motion, so the avatars glide to their new places.
 * `flushSync` draws the new tree inside the transition. Whatever `onOpen` returns is dropped: the
 * browser would wait for a returned promise (a router's navigation), with the page frozen.
 */
export function openGliding(onOpen: (id: string) => void, id: string): void {
  if (
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.startViewTransition(() => {
      flushSync(() => {
        onOpen(id);
      });
    });
  } else {
    onOpen(id);
  }
}

/**
 * After the tree moves to another person: scrolls so their card sits a third of the window (at
 * most 15rem) below the top, with their parents in view above it, and moves keyboard focus to
 * their name, so screen readers announce it. Every box that scrolls the card scrolls, the app's
 * own scroll container as well as the window. Only after `focus` changes, once the new person is
 * drawn (`built` is the tree as built, or null): never on the first drawing, nor when only the
 * data changes.
 */
export function useMoveAfterOpen(treeRef: RefObject<HTMLElement | null>, focus: string, built: unknown): void {
  const shown = useRef(focus);
  const moving = useRef(false);
  // Whether anyone has been drawn: until then, a new `focus` is not a move (an app may start with
  // a placeholder, "" or an unknown id, until its data arrives).
  const drawnOnce = useRef(false);
  useBrowserLayoutEffect(() => {
    if (shown.current !== focus) {
      shown.current = focus;
      if (drawnOnce.current) moving.current = true;
    }
    const tree = treeRef.current;
    const card = tree?.querySelector<HTMLElement>("[data-focus]");
    if (!built || !tree || !card) return;
    drawnOnce.current = true;
    if (!moving.current) return;
    moving.current = false;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    // The margin is the room left above the card: the browser scrolls each box no further than
    // it can, so a card near the top of the page leaves the page at its top.
    card.style.scrollMarginTop = `${Math.min(window.innerHeight * 0.34, 15 * rem)}px`;
    card.scrollIntoView({ block: "start", behavior: "instant" });
    card.style.scrollMarginTop = "";
    tree.querySelector<HTMLElement>("[data-focus-name]")?.focus({ preventScroll: true });
  }, [treeRef, focus, built]);
}

/**
 * Focus after «show more»: the button goes away with the click, so the first child it revealed
 * takes the focus. Call the returned function with the button; the focus moves once the tree is
 * built again (`built`).
 */
export function useFocusRevealed(built: unknown): (button: Element) => void {
  const revealing = useRef<{ list: Element; index: number } | null>(null);
  useBrowserLayoutEffect(() => {
    const revealed = revealing.current;
    if (!revealed || !built) return;
    revealing.current = null;
    // The button's item is where the first hidden child appears.
    revealed.list.children[revealed.index]?.querySelector<HTMLElement>("a[data-person]")?.focus();
  }, [built]);
  return (button) => {
    const item = button.closest("li");
    const list = item?.parentElement;
    if (item && list) revealing.current = { list, index: Array.prototype.indexOf.call(list.children, item) };
  };
}
