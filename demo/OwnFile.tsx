import { type ChangeEvent, type ReactElement, useRef } from "react";
import type { DemoFamily } from "./family";
import type { DemoTexts } from "./texts";

/** How many of a file's problems are listed; the rest are counted. */
const LISTED_ISSUES = 20;

/** What the status says: which thing happened to which file, or that the sample is back. */
export type Status =
  | { kind: "loaded" | "unreadable" | "noPeople" | "cannotShow"; name: string }
  | { kind: "sampleBack" };

type Props = {
  texts: DemoTexts;
  /** The family on show: a file's problems are listed while it is. */
  family: DemoFamily;
  /** The sample's GEDCOM file, in the page's language. */
  sampleUrl: string;
  status: Status | null;
  onFile: (file: File, input: HTMLInputElement) => void;
  onBack: () => void;
};

/** "Try your own tree": opening a GEDCOM file, its problems, and the way back to the sample. */
export function OwnFile({ texts: t, family, sampleUrl, status, onFile, onBack }: Props): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) onFile(file, event.currentTarget);
  };
  // The button goes away with the file: the focus moves to the file input, not to the page.
  const back = () => {
    onBack();
    input.current?.focus();
  };
  const issues = status?.kind === "loaded" ? family.issues : [];
  return (
    <section className="own" aria-labelledby="own-title">
      <h2 id="own-title">{t.ownTitle}</h2>
      <p>{t.ownText}</p>
      <div className="own-controls">
        <label className="own-file">
          <span>{t.fileLabel}</span>
          <input ref={input} type="file" accept=".ged,.GED,text/plain" onChange={change} />
        </label>
        <a href={sampleUrl} download="karydas.ged">
          {t.downloadSample}
        </a>
        {family.fileName !== null && (
          <button type="button" onClick={back}>
            {t.backToSample}
          </button>
        )}
      </div>
      {/* Only the one-sentence summary is announced: the list after it may be long. */}
      <div role="status" className="own-status">
        {status === null ? null : issues.length > 0 ? (
          <h3>{t.problems(issues.length)}</h3>
        ) : status.kind === "sampleBack" ? (
          <p>{t.sampleBack}</p>
        ) : (
          <p className={status.kind === "loaded" ? undefined : "problem"}>{t[status.kind](status.name)}</p>
        )}
      </div>
      {issues.length > 0 && (
        <div className="issues">
          <p>{t.problemsNote}</p>
          {/* kinship's messages are English only. */}
          <ul lang="en">
            {issues.slice(0, LISTED_ISSUES).map((issue, i) => (
              <li key={i}>{issue.message}</li>
            ))}
          </ul>
          {issues.length > LISTED_ISSUES && <p>{t.moreProblems(issues.length - LISTED_ISSUES)}</p>}
        </div>
      )}
    </section>
  );
}
