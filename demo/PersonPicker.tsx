import { type ReactElement, useEffect, useId, useState } from "react";
import { resolvePerson } from "./logic";

type Props = {
  label: string;
  /** What to say when the text is no one in the list. */
  error: string;
  /** The id of the shared `datalist` of labels. */
  listId: string;
  /** The picked person's id. */
  value: string;
  labels: ReadonlyMap<string, string>;
  names: ReadonlyMap<string, string>;
  onPick: (id: string) => void;
};

/** A labelled text field with a list of the family: shows the label of its value, picks on commit. */
export function PersonPicker({ label, error, listId, value, labels, names, onPick }: Props): ReactElement {
  const id = useId();
  const errorId = `${id}-error`;
  const shown = labels.get(value) ?? "";
  const [text, setText] = useState(shown);
  const [invalid, setInvalid] = useState(false);

  // The value can change from elsewhere (a click in the tree, the button, back): the text follows.
  useEffect(() => {
    setText(shown);
    setInvalid(false);
  }, [shown]);

  const commit = (typed: string) => {
    // Nothing typed picks no one else: the person stays, and so does their label.
    if (typed.trim() === "") {
      setText(shown);
      setInvalid(false);
      return;
    }
    const picked = resolvePerson(typed, labels, names);
    if (picked === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(labels.get(picked) ?? typed);
    if (picked !== value) onPick(picked);
  };

  return (
    <div className="picker">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        list={listId}
        autoComplete="off"
        // Safari's autocorrect replaces text with insertReplacementText, which reads as a pick from the list.
        autoCorrect="off"
        autoCapitalize="off"
        value={text}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(event) => {
          setText(event.target.value);
          // Choosing an option from the list is also a change: commit it at once.
          if (!(event.nativeEvent instanceof InputEvent) || event.nativeEvent.inputType === "insertReplacementText") {
            commit(event.target.value);
          }
        }}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit(event.currentTarget.value);
        }}
        spellCheck={false}
      />
      {invalid ? (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
