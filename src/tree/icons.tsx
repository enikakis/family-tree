/** Two linked rings, the mark of a marriage; it sits in the text, at the size of the font. */
export function Ring() {
  return (
    <svg className="ft-ring" viewBox="0 0 24 24" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="9" cy="13" r="6" />
        <circle cx="15" cy="11" r="6" />
      </g>
    </svg>
  );
}

/** An arrow head pointing up, for the mark of more ancestors above a parent. */
export function ChevronUp() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}
