import { FamilyTree, type FamilyTreeLocale } from "@enikakis99/family-tree";
import { el } from "@enikakis99/family-tree/locales/el";
import { en } from "@enikakis99/family-tree/locales/en";
import type { KinshipLocale } from "@enikakis99/kinship";
import type { GedcomPerson } from "@enikakis99/kinship/gedcom";
import { el as kinshipEl } from "@enikakis99/kinship/locales/el";
import { en as kinshipEn } from "@enikakis99/kinship/locales/en";
import { type ReactElement, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FocusCard } from "./FocusCard";
import { type DemoFamily, loadFamily, relationView } from "./family";
import sampleEn from "./family.en.ged?raw";
import sampleEnUrl from "./family.en.ged?url";
import sampleEl from "./family.ged?raw";
import sampleElUrl from "./family.ged?url";
import { type Lang, parseHash, preferredLanguage, readTheme, serialiseHash, type Theme } from "./logic";
import { OwnFile, type Status } from "./OwnFile";
import { PersonPicker } from "./PersonPicker";
import { LanguageSwitch, ThemeSwitch } from "./Switches";
import { TreeBoundary } from "./TreeBoundary";
import { texts } from "./texts";

const REPOSITORY = "https://github.com/enikakis/family-tree";
const TREE_TEXTS: Record<Lang, FamilyTreeLocale> = { el, en };
const KINSHIP_TEXTS: Record<Lang, KinshipLocale> = { el: kinshipEl, en: kinshipEn };
const THEME_KEY = "family-tree-demo:theme";

/** The invented Karydas family, read once in each language: Greek letters in Greek, Latin in English. */
const SAMPLES: Record<Lang, DemoFamily> = { el: loadFamily(sampleEl, null)!, en: loadFamily(sampleEn, null)! };
const SAMPLE_URLS: Record<Lang, string> = { el: sampleElUrl, en: sampleEnUrl };

/** What the page shows, as the address hash keeps it. */
type View = { person: string; compare: string; lang: Lang };

/**
 * The view an address hash asks for: an unknown or missing person (an old link, a typo) takes the
 * family's start, a missing language the visitor's own. The page's first read takes all three from
 * the hash. Later reads (back, forward, an edited address) are given the `current` view and take
 * only the person: the compared person and the language are the page's settings, not places in
 * history. A compared person the family does not have (for a moment after another family is
 * shown) takes the family's start as well.
 */
function viewOf(hash: string, family: DemoFamily, current?: View): View {
  const asked = parseHash(hash);
  const known = (id: string | null): id is string => id !== null && family.names.has(id);
  const compare = current === undefined ? asked.compare : current.compare;
  return {
    person: known(asked.person) ? asked.person : family.start.person,
    compare: known(compare) ? compare : family.start.compare,
    lang: current?.lang ?? asked.lang ?? preferredLanguage(navigator.languages),
  };
}

const sameView = (a: View, b: View) => a.person === b.person && a.compare === b.compare && a.lang === b.lang;

/** The theme the reader picked on an earlier visit; the system's when storage is refused. */
function storedTheme(): Theme {
  try {
    return readTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage refused (a private window, blocked site data): the theme lasts for this visit.
  }
}

/** The text with the package names in it (`@enikakis99/…`) as code. */
function withCode(text: string): ReactNode[] {
  return text.split(/(@enikakis99\/[\w-]+)/).map((part, i) => (i % 2 === 1 ? <code key={part}>{part}</code> : part));
}

/** The text with "GitHub" in it as a link to the repository. */
function withGitHub(text: string): ReactNode {
  const [before, after] = text.split("GitHub");
  return (
    <>
      {before}
      <a href={REPOSITORY}>GitHub</a>
      {after}
    </>
  );
}

/**
 * The demo page: the family tree around one person, moving around it by the address (every
 * person is a link with the full hash, so back, forward and new tabs work), in Greek or English,
 * light or dark.
 */
export function App(): ReactElement {
  // The family and a number that changes with it, which keys the tree's error boundary. While the
  // sample is on show, it is the one in the page's language (the same people, the same ids).
  const [shown, setShown] = useState({ family: SAMPLES.en, key: 0 });
  const [status, setStatus] = useState<Status | null>(null);
  const [view, setView] = useState(() => viewOf(location.hash, shown.family));
  const [theme, setTheme] = useState(storedTheme);
  const { person, compare, lang } = view;
  const family = shown.family.fileName === null ? SAMPLES[lang] : shown.family;
  const t = texts[lang];
  const name = family.names.get(person) ?? person;
  // The sample's names are in the page's language, marked so for screen readers and hyphenation. A
  // visitor's file may be in any language.
  const nameLang = family.fileName === null ? lang : undefined;

  // The view on show, for the address reads below; kept after each render, never during one.
  const currentView = useRef(view);
  useLayoutEffect(() => {
    currentView.current = view;
  }, [view]);

  // The address says who is in the middle: read on start, after back and forward, and when the
  // reader edits it. Only the first read (in useState above) takes the compared person and the
  // language from it too; later ones keep the page's own and write them into the entry. What the
  // address gets wrong or leaves out is set in place, without a new history entry.
  useEffect(() => {
    const read = () => {
      const next = viewOf(location.hash, family, currentView.current);
      const hash = serialiseHash(next);
      if (location.hash !== hash) history.replaceState(null, "", hash);
      setView((current) => (sameView(current, next) ? current : next));
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, [family]);

  // Only the invented sample's names go in the title: a visitor's file stays out of tabs and history.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = family.fileName === null ? t.docTitle(name) : t.docTitleOwn;
  }, [lang, t, family, name]);

  // The page's colours follow the system unless the reader picked light or dark; set before the
  // first paint, so a page meant to be dark never shows light first.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    return () => root.removeAttribute("data-theme");
  }, [theme]);

  // The same between moves, so the tree is not drawn again for nothing.
  const href = useCallback((id: string) => serialiseHash({ person: id, compare, lang }), [compare, lang]);
  // Another compare person is the same place, so it replaces the history entry. It takes the person
  // in the middle as an argument, so it does not change when the reader moves around the tree.
  const compareWith = useCallback(
    (id: string, middle: string) => {
      history.replaceState(null, "", serialiseHash({ person: middle, compare: id, lang }));
      setView((current) => ({ ...current, person: middle, compare: id }));
    },
    [lang],
  );
  const compareName = family.names.get(compare) ?? compare;
  const renderFocus = useCallback(
    (shown: GedcomPerson) => (
      <FocusCard
        person={shown}
        compareName={compareName}
        relation={relationView(family, compare, shown.id, KINSHIP_TEXTS[lang], lang)}
        lang={lang}
        texts={t}
        onCompare={shown.id === compare ? null : () => compareWith(shown.id, shown.id)}
      />
    ),
    [family, compare, compareName, lang, t, compareWith],
  );
  // Opening someone is a new history entry, so the back button returns to the one before.
  const onOpen = useCallback(
    (id: string) => {
      history.pushState(null, "", href(id));
      setView((current) => ({ ...current, person: id }));
    },
    [href],
  );

  // Another language is the same place, so it replaces the history entry rather than adding one.
  const changeLanguage = (next: Lang) => {
    history.replaceState(null, "", serialiseHash({ person, compare, lang: next }));
    setView((current) => ({ ...current, lang: next }));
  };
  // Another family: the address gets its start before the state changes, so the hash effect that
  // follows agrees (a file may reuse the sample's ids and must not stay on one of them).
  const show = useCallback(
    (next: DemoFamily, nextStatus: Status | null) => {
      history.replaceState(null, "", serialiseHash({ ...next.start, lang }));
      setView((current) => ({ ...current, ...next.start }));
      setShown((current) => ({ family: next, key: current.key + 1 }));
      setStatus(nextStatus);
    },
    [lang],
  );
  const openFile = useCallback(
    async (file: File, input: HTMLInputElement) => {
      let loaded: DemoFamily | null;
      try {
        loaded = loadFamily(await file.text(), file.name);
      } catch {
        setStatus({ kind: "unreadable", name: file.name });
        input.value = "";
        return;
      }
      // Cleared, so the same file can be opened again.
      input.value = "";
      if (loaded === null) setStatus({ kind: "noPeople", name: file.name });
      else show(loaded, { kind: "loaded", name: file.name });
    },
    [show],
  );
  const backToSample = useCallback(() => show(SAMPLES[lang], { kind: "sampleBack" }), [show, lang]);
  // A file the tree cannot draw: the sample comes back and says so. Nothing from the file is logged.
  const cannotShow = useCallback(() => {
    if (family.fileName !== null) show(SAMPLES[lang], { kind: "cannotShow", name: family.fileName });
  }, [family, show, lang]);
  const changeTheme = (next: Theme) => {
    storeTheme(next);
    setTheme(next);
  };

  return (
    <>
      <header className="masthead">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <p className="about">
          {withCode(t.about)} <a href={REPOSITORY}>{t.source}</a>.
        </p>
        <div className="switches">
          <LanguageSwitch texts={t} value={lang} onChange={changeLanguage} />
          <ThemeSwitch texts={t} value={theme} onChange={changeTheme} />
        </div>
        <div className="pickers">
          <PersonPicker
            label={t.personLabel}
            error={t.pickFromList}
            listId="family-people"
            value={person}
            labels={family.labels}
            names={family.names}
            onPick={onOpen}
          />
          <PersonPicker
            label={t.compareLabel}
            error={t.pickFromList}
            listId="family-people"
            value={compare}
            labels={family.labels}
            names={family.names}
            onPick={(id) => compareWith(id, person)}
          />
          <datalist id="family-people">
            {[...family.labels.values()].map((label) => (
              <option key={label} value={label} />
            ))}
          </datalist>
        </div>
      </header>

      <main>
        <div className="column">
          <p className="source">
            {family.fileName === null ? t.sampleSource : t.fileSource(family.fileName, family.input.people.length)}
          </p>
        </div>
        <section className="tree" aria-label={t.treeLabel(name)}>
          <TreeBoundary key={shown.key} onError={cannotShow}>
            <FamilyTree
              data={family.input}
              focus={person}
              href={href}
              onOpen={onOpen}
              locale={TREE_TEXTS[lang]}
              renderFocus={renderFocus}
              nameLang={nameLang}
              theme={theme === "system" ? undefined : theme}
            />
          </TreeBoundary>
        </section>
        <div className="column">
          <OwnFile
            texts={t}
            family={family}
            sampleUrl={SAMPLE_URLS[lang]}
            status={status}
            onFile={openFile}
            onBack={backToSample}
          />
        </div>
      </main>

      <footer className="colophon">
        <p>{t.footer}</p>
        <p>{withGitHub(t.licence)}</p>
      </footer>
    </>
  );
}
