import type { FamilyTreeLocale } from "../locale";
import type { Link } from "./builder";

/**
 * Lines up the generations, writes the generation labels and draws every connector, from the
 * positions the cards actually have on the page.
 *
 * The paths are written into `svg` as markup, so their classes are plain strings that the
 * stylesheet matches inside `.ft-links`: `ft-trunk`, `ft-dash`, `ft-stub` and `ft-g1`…`ft-g4` (the
 * generation of descendants the line leads to). They are prefixed like every other class: an app's
 * own rules for `.trunk` or `.g1` must not reach them.
 * The label rows written into `labelsBox` are plain `div`s with a `span`, and a `data-depth` for
 * descendants.
 *
 * Browser only: it reads layout, so call it from an effect.
 */
export function drawConnectors(
  tree: HTMLElement,
  svg: SVGSVGElement,
  labelsBox: HTMLElement,
  links: Link[],
  branching: boolean,
  locale: FamilyTreeLocale,
) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const origin = tree.getBoundingClientRect();
  // Every card a line can end at, by its key: one pass over the tree, not a search for each line.
  const keyed = new Map<string, HTMLElement>();
  for (const element of tree.querySelectorAll<HTMLElement>("[data-k]")) keyed.set(element.dataset.k!, element);
  const find = (dataKey: string) => keyed.get(dataKey);
  const box = (element: Element) => {
    const r = element.getBoundingClientRect();
    return {
      l: r.left - origin.left,
      t: r.top - origin.top,
      r: r.right - origin.left,
      b: r.bottom - origin.top,
      cx: (r.left + r.right) / 2 - origin.left,
      cy: (r.top + r.bottom) / 2 - origin.top,
      h: r.height,
    };
  };

  // 1. Cards of the same generation get the same height, so the rows line up.
  const equalise = (elements: HTMLElement[]) => {
    for (const element of elements) element.style.minHeight = "";
    const height = Math.max(...elements.map((element) => element.getBoundingClientRect().height));
    for (const element of elements) element.style.minHeight = `${height}px`;
  };
  const byGeneration = new Map<string, HTMLElement[]>();
  tree.querySelectorAll<HTMLElement>("[data-gen]").forEach((element) => {
    const list = byGeneration.get(element.dataset.gen!) ?? [];
    byGeneration.set(element.dataset.gen!, [...list, element]);
  });
  byGeneration.forEach(equalise);
  const byDepth = new Map<string, HTMLElement[]>();
  tree.querySelectorAll<HTMLElement>("[data-depth]").forEach((element) => {
    element.style.minHeight = "";
    if (!branching) return;
    const list = byDepth.get(element.dataset.depth!) ?? [];
    byDepth.set(element.dataset.depth!, [...list, element]);
  });
  byDepth.forEach(equalise);

  // 2. Generation labels in the side gutter: written down the row on narrow trees, across it in a
  // wide gutter on wide ones. A label that does not fit its place (a row of given names only is
  // short; the gutter is narrow) would run over the rows around it or out of the tree, so it takes
  // its short form, or none at all.
  const rows: { row: HTMLElement; span: HTMLElement; short: string }[] = [];
  const label = (text: string, short: string, element: HTMLElement) => {
    const b = box(element);
    const row = document.createElement("div");
    // A generation of descendants takes their colour (see the CSS).
    if (element.dataset.depth) row.dataset.depth = element.dataset.depth;
    row.style.top = `${b.t}px`;
    row.style.height = `${b.h}px`;
    const span = document.createElement("span");
    span.textContent = text;
    row.append(span);
    rows.push({ row, span, short });
    return row;
  };
  labelsBox.replaceChildren(
    ...[...byGeneration].map(([gen, elements]) =>
      label(locale.generationUp(Number(gen)), locale.generationUpShort(Number(gen)), elements[0]),
    ),
    ...[...byDepth].map(([depth, elements]) =>
      label(locale.generationDown(Number(depth)), locale.generationDownShort(Number(depth)), elements[0]),
    ),
  );
  const fits = (row: HTMLElement, span: HTMLElement) => {
    const outer = row.getBoundingClientRect();
    const inner = span.getBoundingClientRect();
    return inner.width <= outer.width && inner.height <= outer.height;
  };
  for (const { row, span, short } of rows) {
    if (fits(row, span)) continue;
    span.textContent = short;
    if (!fits(row, span)) span.textContent = "";
  }

  // 3. Connectors: rounded orthogonal elbows.
  const radius = 0.5 * rem;
  const sign = (value: number) => (value < 0 ? -1 : 1);
  const elbow = (x1: number, y1: number, x2: number, y2: number, ym = (y1 + y2) / 2) => {
    if (Math.abs(x2 - x1) < 1) return `M${x1} ${y1}V${y2}`;
    const r = Math.min(radius, Math.abs(x2 - x1) / 2, Math.abs(ym - y1), Math.abs(y2 - ym));
    const s = sign(x2 - x1);
    return `M${x1} ${y1}V${ym - r}Q${x1} ${ym} ${x1 + s * r} ${ym}H${x2 - s * r}Q${x2} ${ym} ${x2} ${ym + r}V${y2}`;
  };
  const rail = (x1: number, y1: number, x2: number, y2: number) => {
    const r = Math.min(radius, Math.abs(x2 - x1), Math.abs(y2 - y1));
    return `M${x1} ${y1}V${y2 - r}Q${x1} ${y2} ${x1 + sign(x2 - x1) * r} ${y2}H${x2}`;
  };
  const paths: string[] = [];
  const add = (d: string, className = "") => paths.push(`<path class="${className}" d="${d}"/>`);

  const parentsCard = tree.querySelector<HTMLElement>('[data-gen="1"]');
  const focusCard = tree.querySelector<HTMLElement>("[data-focus]");
  const trunk = parentsCard ? box(parentsCard) : null;
  const firstSibling: Record<"left" | "right", number | null> = { left: null, right: null };

  for (const link of links) {
    if (link.type === "down") {
      const a = find(link.from);
      const b = find(link.to);
      if (!a || !b) continue;
      const A = box(a);
      const B = box(b);
      add(elbow(A.cx, A.b, B.cx, B.t, B.t - Math.min(1.1 * rem, (B.t - A.b) / 2)), link.trunk ? "ft-trunk" : "");
    } else if (link.type === "stub") {
      const a = find(link.from);
      if (!a) continue;
      const A = box(a);
      add(`M${A.cx} ${A.t}V${A.t - 1.1 * rem}`, "ft-stub");
    } else if (link.type === "sibling") {
      const b = find(link.to);
      if (!b || !trunk) continue;
      const B = box(b);
      const s = link.side === "right" ? 1 : -1;
      const edge = s > 0 ? B.l : B.r;
      const first = firstSibling[link.side];
      if (first === null) {
        firstSibling[link.side] = B.cy;
        add(`M${trunk.cx} ${B.cy}H${B.cx}`, link.half ? "ft-dash" : "");
        continue;
      }
      const x = edge - s * 0.625 * rem;
      add(`M${x} ${first}V${B.cy - radius}Q${x} ${B.cy} ${x + s * radius} ${B.cy}H${B.cx}`, link.half ? "ft-dash" : "");
    } else if (link.type === "focus") {
      const b = find(link.to);
      if (!b || !focusCard) continue;
      const F = box(focusCard);
      const B = box(b);
      // Down to a marriage's caption, above the children: the children's colour.
      if (branching) add(elbow(F.cx, F.b, B.cx, B.t), "ft-g1");
      else {
        const y = F.b + 0.9 * rem;
        add(
          `M${F.cx} ${F.b}V${y - radius}Q${F.cx} ${y} ${F.cx - radius} ${y}H${B.cx + radius}Q${B.cx} ${y} ${B.cx} ${y + radius}V${B.cy}`,
          "ft-g1",
        );
      }
    } else {
      const a = find(link.from);
      const b = find(link.to);
      if (!a || !b) continue;
      const A = box(a);
      const B = box(b);
      // The generation the line leads to: the child's, or below the parent's for a marriage's caption.
      const depth =
        b.closest<HTMLElement>("[data-depth]")?.dataset.depth ??
        String(Number(a.closest<HTMLElement>("[data-depth]")?.dataset.depth ?? 0) + 1);
      if (branching) {
        const node = a.closest("[data-depth]") ?? a.parentElement!;
        const N = box(node);
        add(elbow(A.cx, N.b, B.cx, B.t, B.t - Math.min(1.1 * rem, (B.t - N.b) / 2)), `ft-g${depth}`);
      } else add(rail(A.cx, A.cy, B.l + 1, B.cy), `ft-g${depth}`);
    }
  }
  // The trunk: from the parents, past the siblings, to the person.
  const focusAvatar = focusCard?.querySelector("[data-k]");
  if (trunk && focusAvatar) add(`M${trunk.cx} ${trunk.b}V${box(focusAvatar).t + 2}`, "ft-trunk");

  // The tree's own box, which holds every card. Not its scroll height: that counts this layer too,
  // which then never shrank after a taller tree and left empty page below the footer.
  svg.setAttribute("width", String(tree.clientWidth));
  svg.setAttribute("height", String(tree.clientHeight));
  svg.innerHTML = paths.join("");
}
