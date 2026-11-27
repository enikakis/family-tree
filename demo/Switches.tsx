import { type ReactElement, useId } from "react";
import type { Lang, Theme } from "./logic";
import type { DemoTexts } from "./texts";

type Option<T extends string> = { value: T; label: string; lang?: string };

type ChoiceProps<T extends string> = {
  legend: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Radio buttons in a fieldset, drawn as a row of pills; the chosen one is filled. */
function Choice<T extends string>({ legend, options, value, onChange }: ChoiceProps<T>): ReactElement {
  const name = useId();
  return (
    <fieldset className="switch">
      <legend>{legend}</legend>
      <div className="switch-options">
        {options.map((option) => (
          <label key={option.value} className="switch-option" lang={option.lang}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Each language named in itself, whatever language the page is in. */
const LANGUAGES: readonly Option<Lang>[] = [
  { value: "el", label: "Ελληνικά", lang: "el" },
  { value: "en", label: "English", lang: "en" },
];

type SwitchProps<T extends string> = { texts: DemoTexts; value: T; onChange: (value: T) => void };

/** The language of the page's texts and of the tree's; names stay as the file writes them. */
export function LanguageSwitch({ texts, value, onChange }: SwitchProps<Lang>): ReactElement {
  return <Choice legend={texts.language} options={LANGUAGES} value={value} onChange={onChange} />;
}

/** The system's colours, or light or dark whatever the system says. */
export function ThemeSwitch({ texts, value, onChange }: SwitchProps<Theme>): ReactElement {
  const options: Option<Theme>[] = [
    { value: "system", label: texts.themeSystem },
    { value: "light", label: texts.themeLight },
    { value: "dark", label: texts.themeDark },
  ];
  return <Choice legend={texts.theme} options={options} value={value} onChange={onChange} />;
}
