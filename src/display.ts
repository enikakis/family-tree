import type { Person } from "@enikakis99/kinship";
import type { UnionRecord } from "./family";
import type { FamilyTreeLocale } from "./locale";

/** Readers for your own person shape; each one replaces the default that reads the field of that name. */
export type PersonFields<P> = {
  /** The full name. */
  name?: (person: P) => string;
  given?: (person: P) => string | undefined;
  surname?: (person: P) => string | undefined;
  nickname?: (person: P) => string | undefined;
  /** The surname at birth, shown as «το γένος Χ» when it differs from the surname. */
  birthSurname?: (person: P) => string | undefined;
  born?: (person: P) => number | undefined;
  died?: (person: P) => number | undefined;
  living?: (person: P) => boolean;
  /** An image URL. */
  photo?: (person: P) => string | undefined;
  /** Replaces the lifespan built from born, died and living. */
  years?: (person: P) => string;
};

/** Readers for your own union shape. */
export type UnionFields<U> = {
  married?: (union: U) => number | undefined;
  place?: (union: U) => string | undefined;
  /** Replaces the wedding line built from the year and the place ("1952, Πάτρα"). */
  wedding?: (union: U) => string;
};

/** How people and unions are read for the screen: what the cards and the lines of text ask for. */
export type Display<P, U> = {
  /** The full name; never empty (falls back to the id). */
  name(person: P): string;
  /** The given name, or the full name when there is none. */
  given(person: P): string;
  /** The surname, or an empty string. */
  surname(person: P): string;
  /** The nickname, already quoted by the locale. */
  nickname(person: P): string | undefined;
  /** The locale's "née X", only when the birth surname differs from the surname. */
  nee(person: P): string | undefined;
  /** "1890–1962", "γ. 1952", "1925–", "π. 1944", or an empty string. */
  years(person: P): string;
  living(person: P): boolean;
  photo(person: P): string | undefined;
  /** Up to two capital letters, for an avatar without a photo. */
  initials(person: P): string;
  /** The birth year, to pass as `createFamily`'s `born` option. */
  born(person: P): number | undefined;
  /** The marriage year, to pass as `createFamily`'s `married` option. */
  married(union: U): number | undefined;
  /** "1952, Πάτρα", "1952", "Πάτρα" or an empty string. */
  wedding(union: U): string;
};

/** A no-break space and a dash that never breaks across lines ("1925–" / "2010" in a narrow column). */
const NBSP = " ";
const YEAR_DASH = "⁠–⁠";

/** Reads one field off an object, without trusting its type. */
const field = (source: object, key: string): unknown => (source as Record<string, unknown>)[key];

/**
 * A string without the spaces around it, only when something is left: a name of spaces counts as
 * missing, so the fallbacks apply and no link reads blank.
 */
const nonEmpty = (value: unknown): string | undefined =>
  typeof value === "string" ? value.trim() || undefined : undefined;

/** A string field, as `nonEmpty` keeps it. */
const text = (source: object, key: string): string | undefined => nonEmpty(field(source, key));

/** A number field, only when it is finite. */
const year = (source: object, key: string): number | undefined => {
  const value = field(source, key);
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

/**
 * Builds the readers the tree uses. By default they read the fields `name`, `given`, `surname`,
 * `nickname`, `birthSurname`, `born`, `died`, `living` and `photo` of a person, and `married` and
 * `place` of a union (what kinship's `fromGedcom` produces); pass accessors for other shapes.
 */
export function createDisplay<P extends Person, U extends UnionRecord>(
  locale: FamilyTreeLocale,
  person: PersonFields<P> = {},
  union: UnionFields<U> = {},
): Display<P, U> {
  const read = (p: P, key: "given" | "surname" | "nickname" | "birthSurname" | "photo"): string | undefined => {
    const accessor = person[key];
    return nonEmpty(accessor ? accessor(p) : text(p, key));
  };
  const readYear = (p: P, key: "born" | "died"): number | undefined => {
    const value = person[key] ? person[key](p) : year(p, key);
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  };

  const given = (p: P) => read(p, "given");
  const surname = (p: P) => read(p, "surname");
  const name = (p: P): string =>
    nonEmpty(person.name ? person.name(p) : text(p, "name")) ??
    nonEmpty([given(p), surname(p)].filter(Boolean).join(" ")) ??
    p.id;
  const born = (p: P) => readYear(p, "born");
  const married = (u: U): number | undefined => {
    const value = union.married ? union.married(u) : year(u, "married");
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  };
  const living = (p: P): boolean => (person.living ? person.living(p) : field(p, "living") === true);

  return {
    name,
    given: (p) => given(p) ?? name(p),
    surname: (p) => surname(p) ?? "",
    nickname(p) {
      const nickname = read(p, "nickname");
      return nickname === undefined ? undefined : locale.quote(nickname);
    },
    nee(p) {
      const birth = read(p, "birthSurname");
      return birth !== undefined && birth !== surname(p) ? locale.nee(birth) : undefined;
    },
    years(p) {
      if (person.years) return person.years(p);
      const from = born(p);
      const to = readYear(p, "died");
      if (from !== undefined && to !== undefined) return `${from}${YEAR_DASH}${to}`;
      if (from !== undefined) return living(p) ? `${locale.bornAbbr}${NBSP}${from}` : `${from}${YEAR_DASH}`;
      if (to !== undefined) return `${locale.diedAbbr}${NBSP}${to}`;
      return "";
    },
    living,
    photo: (p) => read(p, "photo"),
    initials(p) {
      const parts = [given(p), surname(p)].filter((part): part is string => part !== undefined);
      const words = parts.length > 0 ? parts : name(p).split(/\s+/).filter(Boolean).slice(0, 2);
      return words
        .map((word) => [...word][0])
        .join("")
        .toUpperCase();
    },
    born,
    married,
    wedding(u) {
      if (union.wedding) return union.wedding(u);
      const when = married(u);
      const place = nonEmpty(union.place ? union.place(u) : text(u, "place"));
      return [when === undefined ? undefined : String(when), place].filter(Boolean).join(", ");
    },
  };
}
