# @enikakis99/family-tree

One person's family as a tree you scroll, not pan: a React component that fits the width and works
on phones and with screen readers.

[![CI](https://img.shields.io/github/actions/workflow/status/enikakis/family-tree/ci.yml?branch=main&label=CI)](https://github.com/enikakis/family-tree/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@enikakis99/family-tree)](https://www.npmjs.com/package/@enikakis99/family-tree)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[Live demo](https://enikakis.github.io/family-tree/)** · [Design](docs/design.md) ·
[Roadmap](docs/PLAN.md)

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

Import `@enikakis99/family-tree/style.css` once, anywhere in your app. The tree's layout, colours
and themes are all in that one stylesheet: without it, the tree is unstyled HTML.

Keep `data`, `href`, `person`, `union` and `renderFocus` the same from one render to the next:
define them at module level, as here, or make them with `useMemo` and `useCallback`. New ones on
every render make the tree redraw its cards and lines each time, and new `data`, `person` or
`union` make it index the family again.

The tree takes the width of its container, never the width of its content: it sets
`container-type: inline-size` on its root. So in a flex row or an `auto` grid column it shrinks to
nothing. Give it a width there: `flex: 1` on the tree (through `className`) or on its wrapper, a
`minmax(0, 1fr)` grid column, or a `width`.

Keep the same tree mounted while `focus` changes. When `focus` changes, the tree scrolls to the
person, with their parents in view, and moves the keyboard focus to their name. It never does this
on its first drawing, so a tree that is mounted again for each person (a `key` that changes, a new
page) does neither.

With the Next.js app router, render the tree from a client component (`"use client"`) of your own:
its props include functions, which a server component cannot pass.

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

const href = (id: string) => `/people/${id}`;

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
| `onOpen` | `(id: string) => void` | none: links just navigate | Called with a person's id on a plain click; modified clicks (a new tab or window) follow the link. Set `focus` in it, in your own state, not through anything that settles later (a router's transition). |
| `locale` | `FamilyTreeLocale` | English | The tree's texts: `el` or `en`, from the `./locales/el` and `./locales/en` entries, or your own. |
| `person` | `PersonFields<P>` | the fields in [Your data](#your-data) | Readers for your person shape: name, years, photo… |
| `union` | `UnionFields<U>` | the fields in [Your data](#your-data) | Readers for your union shape: the wedding. |
| `renderFocus` | `(person: P) => ReactNode` | none | Your own content in the person's card: dates and places, a life story, buttons. The classes `ft-facts` (for a `dl`) and `ft-bio` are styled for it. |
| `nameLang` | `string` | none | `lang` on names, when they are in another language than the texts. |
| `theme` | `"light" \| "dark"` | follows the system | Light or dark. |
| `className` | `string` | none | Classes added to the root element. |

`P` and `U` are your person and union types, inferred from `data`. Keep `data`, `href`, `person`,
`union` and `renderFocus` the same between renders ([Usage](#usage)). The root entry exports the
types: `FamilyTreeProps`, `FamilyInput`, `PersonFields`, `UnionFields`, `FamilyTreeLocale`,
`UnionRecord`, `Person` and `Sex`.
