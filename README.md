# @enikakis99/family-tree

One person's family as a tree you scroll, not pan: a React component that fits the width and works
on phones and with screen readers.

[![CI](https://img.shields.io/github/actions/workflow/status/enikakis/family-tree/ci.yml?branch=main&label=CI)](https://github.com/enikakis/family-tree/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@enikakis99/family-tree)](https://www.npmjs.com/package/@enikakis99/family-tree)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[Live demo](https://enikakis.github.io/family-tree/)** · [Design](docs/design.md) ·
[Roadmap](docs/PLAN.md)

<a href="https://enikakis.github.io/family-tree/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/enikakis/family-tree/main/docs/images/demo-dark.png">
    <img src="https://raw.githubusercontent.com/enikakis/family-tree/main/docs/images/demo-light.png" alt="The live demo, in English, with the names in Greek letters: Dimos Karydas in the middle, his parents, grandparents and great-grandparents above, his sister and half-brother beside him, and his children and grandchildren below. The card says how he is related to Leon Karydas: grandfather, related by blood in the direct line, 2nd degree." width="825">
  </picture>
</a>

It is built on [`@enikakis99/kinship`](https://github.com/enikakis/kinship), which does the family
lookups (parents, children, half-siblings) and reads GEDCOM files into the data the tree takes.

Many family tree views draw the whole family as one picture, in an SVG or on a canvas, that you
drag and zoom. On a phone that is awkward, and screen readers cannot read it. This one shows one
person at a time: their ancestors above, their brothers and sisters beside them, the person in the
middle, and their descendants below, grouped by marriage. Click anyone and they move to the middle.

- **You scroll, you don't pan or zoom.** The tree is as wide as its container and as long as the
  family, and the page scrolls as any page does.
- **It fits the width.** As many generations of ancestors as fit, cards in three densities (full,
  smaller, and given names only on the top row), and descendants that branch out as a tree on wide
  screens and become an indented list on narrow ones.
- **It is real HTML.** Nested lists and real links, so screen readers, the keyboard, "open in new
  tab" and the browser's find all work. The lines between the cards are a decorative SVG layer.

## Install

```sh
npm install @enikakis99/family-tree
```

React and React DOM 18 or 19 are peer dependencies, which your app already has;
`@enikakis99/kinship` comes with the package. Your tooling needs Node 22.18 or later, and the tree
runs in any modern browser. Minified and gzipped (esbuild, React and React DOM left out, kinship
included, measured 2026-11-27): `FamilyTree` with the Greek and English texts, about 10.0 kB; the
`./layout` entry alone, about 2.4 kB. `style.css` is about 5.7 kB gzipped.

## Usage

```tsx
import { FamilyTree } from "@enikakis99/family-tree";
import { en } from "@enikakis99/family-tree/locales/en";
import "@enikakis99/family-tree/style.css";
import { useState } from "react";

// Outside the component, so the tree gets the same data and functions on every render.
const family = {
  people: [
    { id: "petros", sex: "male", given: "Petros", surname: "Papadopoulos", born: 1890, died: 1962 },
    { id: "sofia", sex: "female", given: "Sofia", surname: "Papadopoulou", born: 1895, died: 1971 },
    { id: "nikos", sex: "male", given: "Nikos", surname: "Papadopoulos", born: 1920, died: 1998 },
    { id: "maria", sex: "female", given: "Maria", surname: "Papadopoulou", born: 1925, died: 2010 },
    { id: "eleni", sex: "female", given: "Eleni", surname: "Papadopoulou", born: 1950 },
    { id: "pavlos", sex: "male", given: "Pavlos", surname: "Papadopoulos", born: 1953 },
    { id: "katerina", sex: "female", given: "Katerina", surname: "Papadopoulou", born: 1956 },
  ],
  parents: [
    ["petros", "nikos"], // [parent, child]
    ["sofia", "nikos"],
    ["nikos", "eleni"],
    ["maria", "eleni"],
    ["nikos", "pavlos"],
    ["maria", "pavlos"],
  ],
  unions: [
    { a: "petros", b: "sofia" },
    { a: "nikos", b: "maria", married: 1948, place: "Patras" },
    { a: "pavlos", b: "katerina", married: 1979 },
  ],
} as const;

const href = (id: string) => `#${id}`;

export function App() {
  const [focus, setFocus] = useState("pavlos");
  return <FamilyTree data={family} focus={focus} href={href} onOpen={setFocus} locale={en} />;
}
```

This example keeps the person in state only, so a link opened in a new tab shows Pavlos again. To
make the links work, read the address too ([Moving around](#moving-around)).

Import `@enikakis99/family-tree/style.css` once, anywhere in your app. The tree's layout, colours
and themes are all in that one stylesheet: without it, the tree is unstyled HTML.

Keep `data`, `href`, `locale`, `person`, `union` and `renderFocus` the same from one render to the
next: define them at module level, as here, or make them with `useMemo` and `useCallback`. New ones
on every render make the tree redraw its cards and lines each time, and new `data`, `person` or
`union` make it index the family again.

The tree takes the width of its container, never the width of its content: it sets
`container-type: inline-size` on its root. So in a flex row or an `auto` grid column it shrinks to
nothing. Give it a width there: `flex: 1` on the tree (through `className`) or on its wrapper, a
`minmax(0, 1fr)` grid column, or a `width`.

Keep the same tree mounted while `focus` changes. When `focus` changes, the tree scrolls to the
person, with their parents in view, and moves the keyboard focus to their name. It never does this
on its first drawing, so a tree that is mounted again for each person (a `key` that changes, a new
page) does neither.

With the Next.js app router, render the tree from a client component of your own: its props include
functions, which a server component cannot pass ([Server rendering and
Next.js](#server-rendering-and-nextjs)).

## Your data

The data is kinship's input shape, with your own fields on people and marriages:

- `people`: your person objects. Each needs an `id` and a `sex` (`"female"`, `"male"` or
  `"unknown"`); every other field is yours.
- `parents`: `[parentId, childId]` pairs.
- `unions`: marriages, as `{ a, b }` with the two spouses' ids, and any fields of yours.

`parents` and `unions` may be left out. Links and marriages that name an unknown id are skipped.

By default the tree reads these fields of a person, when they are there:

| Field | What it shows |
|---|---|
| `name` | The full name. Without it, `given` and `surname` joined; without those, the `id`. |
| `given` | The given name, on the cards of ancestors and in captions such as "Children with Maria". Without it, the full name. |
| `surname` | The surname, with the given name on the cards of ancestors, and in the initials. |
| `nickname` | A nickname, shown in quotes: “Takis”, in Greek «Τάκης». |
| `birthSurname` | The surname at birth, as "née Andreou" under a spouse's name in the person's card, when it differs from `surname`. |
| `born`, `died` | The years, as numbers: "1890–1962", "1925–", "d. 1962". `born` also orders brothers and sisters, and children, oldest first. |
| `living` | `true` for someone alive: their years read "b. 1950", not "1950–". |
| `photo` | An image URL for the avatar. Without it, the avatar shows the initials. |

And these of a union:

| Field | What it shows |
|---|---|
| `married` | The wedding year, as a number: "married 1948". It also orders a person's marriages. |
| `place` | Where they married, after the year: "married 1948, Patras". |

Only finite numbers count as years, and text of only spaces counts as missing.

When your fields have other names, pass readers. `person` takes a `PersonFields` object and `union`
a `UnionFields` object: a function for each field you read your own way, named as above. The other
fields keep their defaults. Two readers have no field behind them: `years` replaces the whole
lifespan ("1890–1962"), and `wedding` the whole wedding line ("1948, Patras").

```tsx
import { type FamilyInput, FamilyTree, type PersonFields, type Sex } from "@enikakis99/family-tree";

// Your people, as your database or API gives them.
type Relative = {
  id: string;
  sex: Sex;
  firstName: string;
  lastName: string;
  birthYear: number;
  deathYear?: number;
  image?: string;
};

// Outside the component, like the data: new readers on every render would index the family again.
export const readers: PersonFields<Relative> = {
  given: (person) => person.firstName,
  surname: (person) => person.lastName,
  born: (person) => person.birthYear,
  died: (person) => person.deathYear,
  photo: (person) => person.image,
};

const href = (id: string) => `/people/${encodeURIComponent(id)}`;

type Props = { data: FamilyInput<Relative>; focus: string; onOpen: (id: string) => void };

export function RelativesTree({ data, focus, onOpen }: Props) {
  return <FamilyTree data={data} focus={focus} href={href} onOpen={onOpen} person={readers} />;
}
```

Without a `name` reader, the full name is `given` and `surname` joined, so here it comes from
`firstName` and `lastName`.

A GEDCOM file needs no readers. kinship's `fromGedcom` gives this shape, with `name`, `given`,
`surname`, `born` and `died` on people and `married` and `place` on unions. The ids are the file's
record ids, such as `I1`. Add `@enikakis99/kinship` to your own dependencies to import it:

```ts
import { fromGedcom } from "@enikakis99/kinship/gedcom";

const data = fromGedcom(text); // the file's contents, as a string
```

What it reads and what it skips is in
[kinship's README](https://github.com/enikakis/kinship#fromgedcomtext-read-a-gedcom-file).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `data` | `FamilyInput<P, U>` | required | Your people, parent links and marriages ([Your data](#your-data)). |
| `focus` | `string` | required | The id of the person in the middle. An id that is not in `data` draws an empty tree. When it changes, the tree moves: it scrolls to the person, with their parents in view, and their name takes the focus. |
| `href` | `(id: string) => string` | required | The address of a person's link. Every person is a real link, so new tabs and the back button work. |
| `onOpen` | `(id: string) => void` | none: links just navigate | Called with a person's id on a plain click; modified clicks (a new tab or window) follow the link. Set `focus` in it, in your own state, not through anything that settles later (a router's transition). See [Moving around](#moving-around). |
| `locale` | `FamilyTreeLocale` | English | The tree's texts: `el` from `@enikakis99/family-tree/locales/el`, `en` from `@enikakis99/family-tree/locales/en`, or your own ([Languages](#languages)). |
| `person` | `PersonFields<P>` | the fields in [Your data](#your-data) | Readers for your person shape: name, years, photo… |
| `union` | `UnionFields<U>` | the fields in [Your data](#your-data) | Readers for your union shape: the wedding. |
| `renderFocus` | `(person: P) => ReactNode` | none | Your own content in the person's card: dates and places, a life story, buttons. The classes `ft-facts` (for a `dl`) and `ft-bio` are styled for it ([The person's card](#the-persons-card)). |
| `nameLang` | `string` | none | `lang` on names, when they are in another language than the texts. |
| `theme` | `"light" \| "dark"` | follows the system | Light or dark ([Theming](#theming)). |
| `className` | `string` | none | Classes added to the root element. |

`P` and `U` are your person and union types, inferred from `data`. Keep `data`, `href`, `locale`,
`person`, `union` and `renderFocus` the same between renders ([Usage](#usage)). The root entry
exports the types: `FamilyTreeProps`, `FamilyInput`, `PersonFields`, `UnionFields`,
`FamilyTreeLocale`, `UnionRecord`, `Person` and `Sex`.

## Moving around

Every person in the tree is a real link to `href(id)`, so new tabs, copied links and the back button
work. A plain click on a person calls `onOpen(id)` instead of following the link, and so does Enter
on a focused one. Clicks with a modifier key (Ctrl, Cmd, Shift, Alt) and middle clicks follow the
link, as every click does when there is no `onOpen`.

In `onOpen`, set `focus` to the id. To keep the address in step, change it there too, and set
`focus` from it on back and forward, as the [Next.js example](#server-rendering-and-nextjs) does.
With a router, navigate in `onOpen` and derive `focus` from the address, as long as the router
changes it synchronously:

- Where the browser has view transitions and the reader has not asked for less motion, `onOpen` runs
  inside one (`document.startViewTransition`, with React's `flushSync`), and the avatars glide from
  their old places to their new ones. For that, `focus` must change while `onOpen` runs, in the same
  frame.
- A router that changes the address in a React transition, or after loading data, settles too late:
  the tree still moves, without the glide.
- Whatever `onOpen` returns is ignored, so the view transition never waits for a navigation's
  promise.

After a move, once the new person is drawn, the page scrolls so their card sits about a third of the
window's height below the top (15rem at most), with their parents in view above it, and the keyboard
focus moves to their name. This never happens on the first drawing, nor when only the data changes,
so keep the same tree mounted ([Usage](#usage)).

- **Every scrolling ancestor scrolls.** The tree calls `scrollIntoView` on the card, so the window
  and any scrolling box of yours around the tree all scroll. The scroll is instant.
- **Fixed headers.** A fixed header covers the top of the window. Set `scroll-padding-top` to its
  height on the scrolling element (`html` for the window), and the card lands below it.
- **Near the top.** When the card is close to the top of the page, the page scrolls only as far as
  it can.

When the reader asks for less motion (`prefers-reduced-motion: reduce`), `onOpen` runs without a
view transition, and the stylesheet turns off the avatars' animation in any view transition of
yours.

The package times the avatars' glide: half a second, easing out. Each avatar has
`view-transition-class: ft-person`, and `style.css` times `::view-transition-group(*.ft-person)`, so
the avatars glide this way in any view transition on the page, yours too. The rest of the page
crossfades in the root transition, which is yours to time. The browser's default is a quarter of a
second. To match the avatars:

```css
::view-transition-group(root) {
  animation-duration: 0.5s;
}
```

## The person's card

The card in the middle shows the person's avatar, name, nickname and years, then their spouses with
the weddings. `renderFocus` puts your own content between the years and the spouses: facts, a life
story, links or buttons. It is called with the person in the middle: one of your own person objects.

Two classes are styled for it:

- `ft-facts`, on a `dl`, with each row a `div` holding a `dt` and a `dd`;
- `ft-bio`, on a paragraph. It keeps the line breaks of your text.

```tsx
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
```

Pass it as `renderFocus={renderFocus}`. When there is nothing to show, return `null`, not an
empty fragment: the card counts a fragment as content, even an empty one, and gives it the first
column on wide screens.

The card is at most 40rem wide. In a tree 60rem wide or more it widens to 48rem, and your content
and the spouses sit side by side in two columns; either one alone takes the whole width. Content
wider than its column runs out of the card instead of widening it: an image without `max-width`, or
a wide table. Give images `max-width: 100%`, and put a table in a box with `overflow-x: auto`.

## Theming

The tree has a light and a dark theme, and follows the system's setting
(`prefers-color-scheme`). `theme="light"` or `theme="dark"` fixes one. It sets `data-ft-theme` on
the tree's root element, the only place the stylesheet reads it: a theme attribute or class on your
page's `html` does not reach the tree. A site with its own light and dark switch passes the reader's
choice through `theme`, and leaves it out to follow the system, as the demo does.

The colours, the corner radius and the display font are custom properties, set on the tree's root:

| Property | What it sets | Light | Dark |
|---|---|---|---|
| `--ft-bg` | The background of the tree and of its cards | `hsl(40 20% 99%)` | `hsl(220 18% 9%)` |
| `--ft-fg` | The text | `hsl(220 15% 14%)` | `hsl(40 15% 92%)` |
| `--ft-muted` | The background of the avatars, and of a hovered sibling, spouse or descendant | `hsl(40 15% 96%)` | `hsl(220 14% 15%)` |
| `--ft-muted-fg` | Secondary text: years, nicknames, captions, the ancestors' generation labels, the initials; and the border of a living person's avatar | `hsl(220 8% 40%)` | `hsl(220 8% 65%)` |
| `--ft-border` | The borders of the cards and avatars, and the rules between and inside them | `hsl(220 12% 90%)` | `hsl(220 12% 20%)` |
| `--ft-accent` | The person's card and avatar, the line down to them from their parents, the marriage rings, the half-sibling tag, the mark for more ancestors, the "Show more" button and "see" links, the rule beside `ft-bio`, a hovered avatar | `hsl(15 55% 42%)` | `hsl(15 55% 60%)` |
| `--ft-accent-fg` | Text on the accent: the mark for more ancestors, hovered | `hsl(40 20% 99%)` | `hsl(220 18% 9%)` |
| `--ft-line` | The lines between the ancestors, and to the brothers and sisters | `hsl(220 9% 70%)` | `hsl(220 8% 36%)` |
| `--ft-gen-1` | The children: their avatars' rings, the lines down to them, their generation label | `hsl(165 45% 32%)` | `hsl(165 40% 52%)` |
| `--ft-gen-2` | The grandchildren, the same way | `hsl(212 55% 45%)` | `hsl(212 60% 66%)` |
| `--ft-gen-3` | The great-grandchildren | `hsl(280 32% 48%)` | `hsl(280 38% 70%)` |
| `--ft-gen-4` | The great-great-grandchildren | `hsl(32 70% 38%)` | `hsl(36 70% 58%)` |
| `--ft-radius` | The cards' corner radius (twice that on the person's card) | `0.375rem` | the same |
| `--ft-font-display` | The font of the person's name and of the initials | `inherit` | the same |

The theme sets them with no specificity (in `:where(…)`), so any rule of yours on the tree's root
wins, in both themes, without `!important`: a class passed through `className`, or a rule for
`.ft-root`, as long as it is not in a cascade layer (below).

A value of yours holds in both themes. To give the dark theme its own, write the dark rules the way
the stylesheet does: dark with the system unless `theme="light"`, and dark whenever `theme="dark"`.
Here `my-tree` is the class passed through `className`:

```css
.my-tree {
  --ft-accent: hsl(210 60% 40%);
  --ft-font-display: Georgia, serif;
}
@media (prefers-color-scheme: dark) {
  .my-tree:not([data-ft-theme="light"]) {
    --ft-accent: hsl(210 60% 65%);
  }
}
.my-tree[data-ft-theme="dark"] {
  --ft-accent: hsl(210 60% 65%);
}
```

The accent is also a text colour (the person's initials, the half-sibling tag), so give it at least
4.5:1 contrast with `--ft-bg` and `--ft-muted` in each theme, as these two have. `--ft-accent-fg` is
the text on the accent; its default, the theme's background, suits an accent like these. A site
with its own theme variables can set `--ft-accent: var(--brand)` once, on the tree's root, and let
the page switch `--brand` between its themes, as the demo does. The demo sets the background, the
accent and the display font this way, so the screenshot at the top is not the tree's default look.

Set them on the root itself. The theme sets every one there, so a value on an element above it
(`:root`, `body`) does not reach the tree. The exception is `--ft-font-display`: its default,
`inherit`, takes the value of an element above that sets it; without one, the name and the initials
keep the font around the tree.

Every class the tree uses starts with `ft-`, and so does every custom property, so they do not
clash with yours.

`style.css` is not in a cascade layer, and CSS outside any layer beats CSS in a layer, whatever the
specificity. So the tree's defaults beat your layered rules, such as Tailwind v4's utilities: an
arbitrary property like `[--ft-accent:…]` in `className` loses. You can import the stylesheet into a
layer, from your CSS instead of from JavaScript, after Tailwind's own import:

```css
@import "tailwindcss";
@import "@enikakis99/family-tree/style.css" layer(components);
```

Layers are ordered by where they first appear, so the tree's import must come after Tailwind's:
before it, `components` would come ahead of Tailwind's `base`, and Tailwind's reset would beat the
tree. Once the stylesheet is in a layer, every rule of yours outside one beats the tree's, so a
site-wide `a { … }` would restyle the people's links too.

Or leave the stylesheet unlayered, and keep your overrides of the tree outside any layer.

## Languages

The tree's texts come in Greek and English: `el` from `@enikakis99/family-tree/locales/el` and `en`
from `@enikakis99/family-tree/locales/en`. English is the default. The tree's root takes the texts'
language as its `lang`.

The Greek texts put the article and the accusative after «με», from the given name and the sex:
«Παιδιά με τον Παύλο», «Με τη Μαρία». A name of unknown sex stays as it is, without an article.

For another language, write an object of type `FamilyTreeLocale` (from the root entry). Every member
is documented in [`src/locale.ts`](src/locale.ts), with where it appears: on the page, or only for
screen readers. Some are functions, for counts and names: `childCount(3)` is "3 children",
`childrenWith({ given: "Maria", sex: "female" })` is "Children with Maria". Start from
`{ ...en, lang: "fr", … }` to keep English for what you have not translated yet. Define it at module
level, like the data: a new object on every render redraws the tree.

Names stay as given: the texts are translated, the names are not. When the names are in another
language than the texts, such as Greek names under English texts, set `nameLang` to theirs. It
becomes the names' `lang`, so screen readers read them in that language and browsers hyphenate them
by its rules.

## Accessibility

- **Real HTML.** The tree is a region named after the person ("Family tree: Pavlos Papadopoulos").
  Each of its parts (ancestors, siblings, the person, descendants) is a labelled section, the people
  are in nested lists, and the person's name is a heading. Each couple of ancestors is introduced to
  screen readers as whose parents they are ("Pavlos Papadopoulos, parents:").
- **Headings.** The person's name is an `h2`, and the heading over their spouses ("Spouse" or
  "Spouses") an `h3`. The levels are fixed, so place the tree where an `h2` fits your page's
  outline, such as under the page's `h1`.
- **Decoration stays out of the way.** The lines (an SVG layer), the generation labels in the side
  gutter and the avatars are hidden from screen readers (`aria-hidden`).
- **The focus follows a move.** After a move, the new person's name takes the keyboard focus, so
  screen readers announce it.
- **The keyboard.** Every person is a link: Tab reaches them all in page order, and Enter opens one.
  "Show more" is a button, and after it the focus goes to the first child it revealed.
- **Checked with axe.** The browser tests run axe-core on the tree at 360, 768 and 1280px wide, in
  the light and the dark theme, around three people of the test family, with the lines and without
  them (axe cannot see through an SVG). They also check that a hovered person's initials keep their
  contrast, in both themes.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, there is no glide
  ([Moving around](#moving-around)).

## Server rendering and Next.js

The root entry, `@enikakis99/family-tree`, is marked `"use client"`: with React Server Components,
as in the Next.js app router, `FamilyTree` is a client component. The `./layout` and `./locales/*`
entries have no React and no such mark.

On the server, the tree renders its region, empty but named after the person, and draws the family
in the browser: what fits depends on its width, which only the browser can measure. Its first render
in the browser is the same empty region, so hydration matches.

Its props include functions: `href`, `onOpen`, `renderFocus`, the readers, and the texts, which are
objects with functions. A server component cannot pass functions to a client component, so render
the tree from a client component of your own. It takes what the server can pass, such as the family
and the id from the route, and holds the functions itself:

```tsx
"use client";

import { type FamilyInput, FamilyTree, type Person } from "@enikakis99/family-tree";
import { useEffect, useState } from "react";

// A person's page is /people/<id>.
const href = (id: string) => `/people/${encodeURIComponent(id)}`;

/** The id in a person's address, or null on any other page. */
function idIn(path: string): string | null {
  const id = /^\/people\/([^/]+)$/.exec(path)?.[1];
  return id === undefined ? null : decodeURIComponent(id);
}

// What a server component can pass: data, no functions.
type Props = { data: FamilyInput<Person>; id: string };

export function FamilyView({ data, id }: Props) {
  const [focus, setFocus] = useState(id);

  // The address says who is in the middle: when the view mounts, and on back and forward.
  useEffect(() => {
    const read = () => {
      const shown = idIn(location.pathname);
      if (shown !== null) setFocus(shown);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  // A new address, and the person in the middle at once, so the avatars glide.
  const onOpen = (next: string) => {
    history.pushState(null, "", href(next));
    setFocus(next);
  };

  return <FamilyTree data={data} focus={focus} href={href} onOpen={onOpen} />;
}
```

Your page, a server component such as `app/people/[id]/page.tsx`, loads the family and renders
`<FamilyView data={data} id={id} />`. A locale, readers or `renderFocus` go in `FamilyView` too,
since the page cannot pass them. `onOpen` changes the address with the browser's
`history.pushState`, which the Next.js router supports from version 14.1, and moves the tree in the
same frame, so the avatars glide. When `FamilyView` mounts, and on back and forward, it sets the
person from the address.

`history.pushState` changes only the address: your page does not run again. Whatever else it
renders from the id, such as a heading or its metadata (the title), stays on the first person until
a reload. So keep everything that depends on the person inside `FamilyView`, driven by `focus`, or
in `renderFocus`. Or navigate with `router.push`, which renders the page for the new person, but
changes the route in a React transition, which settles too late for the glide
([Moving around](#moving-around)).

## The layout without React

The `./layout` entry is the tree's shape as plain data, with no React: which ancestors fit a width,
the siblings, the children grouped by marriage, and whether the descendants branch as a tree or form
a list. The component draws what it returns, and another framework could draw the same tree from it.
React is an optional peer, so this entry needs none installed. Widths are in rem.

| Export | What it gives |
|---|---|
| `createFamily(data, options?)` | The lookups the others take, over kinship's tree: parents, children, siblings, half-siblings, and each person's marriages in marriage order. `options` reads the name, birth year and wedding year from your own shapes. |
| `pickAncestors(family, id, width)` | The ancestors to draw in `width` rem: as many generations as fit, and how each one is drawn (full cards, smaller ones, or given names only on the top row). `null` without known parents. |
| `parentsInOrder(family, id)` | A person's parents, father first, then mother. |
| `leafWeight(couple)` | The width a couple's branch of ancestors needs, counted in couples of its top row. |
| `EMPTY_WEIGHT` | The share of a row a parent with no known parents keeps: `0.5`. |
| `siblingsOf(family, id)` | Brothers and sisters: older, younger, and of unknown order, each marked half or not. |
| `unionGroups(family, id)` | A person's children by other parent: the marriages in marriage order (childless ones kept), then co-parents with no recorded marriage, then children of no known other parent. |
| `descendantsFitAsTree(family, groups, width)` | Whether the descendants fit as a branching tree in `width` rem; otherwise they are an indented list. |
| `descendantCount(family, id)` | How many people descend from a person. |
| `leafCount(family, id, depth)` | How many leaves a branch has, down to the depth drawn: the width it needs as a tree. |
| `DESCENDANT_DEPTH, CHILDREN_SHOWN` | How deep the descendants are drawn (`4`), and how many children a list shows before "Show more" (`8`). |

It also exports the types: `Family`, `FamilyInput`, `FamilyOptions`, `Spouse`, `UnionRecord`,
`AncestorCouple`, `Pedigree`, `RowMode`, `Sibling`, `UnionGroup`, `Person` and `Sex`.

## Development

```sh
npm install
npm test                # Vitest: unit tests in Node, browser tests in Chromium
npm run test:unit       # only the unit tests, no browser needed
npm run typecheck       # tsc, strict
npm run lint            # Biome
npm run build           # tsup: ESM, CommonJS and types for every entry, and dist/style.css
npm run check:package   # publint and are-the-types-wrong, after a build
npm run test:dist       # smoke test of the built package
npm run demo            # the live demo, served from the source by Vite
npm run demo:build      # the demo as a static site in demo/dist
```

The browser tests need Chromium: run `npx playwright install chromium` once.

The design and its reasoning are in [docs/design.md](docs/design.md), the roadmap in
[docs/PLAN.md](docs/PLAN.md).

## License

[MIT](LICENSE)
