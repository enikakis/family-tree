import type { Person } from "@enikakis99/kinship";
import { userEvent } from "@vitest/browser/context";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import "../style.css";
import type { FamilyInput } from "../family";
import { el } from "../locales/el";
import { input, person, type TestPerson, type TestUnion } from "../testing/fixtures";
import { FamilyTree, type FamilyTreeProps } from "./FamilyTree";

/** The test family's tree in Greek, in a 1280px-wide wrapper, with any of its props replaced. */
function tree(props: Partial<FamilyTreeProps<TestPerson, TestUnion>> = {}): ReactNode {
  return (
    <div style={{ width: "1280px" }}>
      <FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} {...props} />
    </div>
  );
}

/**
 * Runs a click and tells whether the tree prevented its default. The click is cancelled afterwards
 * (a listener on the document runs after the tree's), so the test page never follows the link.
 */
async function prevented(click: () => unknown): Promise<boolean> {
  let result: boolean | undefined;
  const record = (event: Event) => {
    result = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", record);
  try {
    await click();
  } finally {
    document.removeEventListener("click", record);
  }
  if (result === undefined) throw new Error("no click reached the document");
  return result;
}

/**
 * A click dispatched on the element, with modifier keys. A real ctrl-click is a right click on
 * macOS, so modified clicks are dispatched rather than made with the mouse.
 */
const dispatchClick =
  (element: Element, init: MouseEventInit = {}) =>
  () =>
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));

describe("the person's card", () => {
  it("is in a region named after the person", async () => {
    const screen = render(tree());
    const region = screen.getByRole("region", { name: "Γενεαλογικό δέντρο: Νίκος Παπαδόπουλος" });
    await expect.element(region).toHaveAttribute("role", "region");
  });

  it("names the person in a heading that can take focus and labels the card", async () => {
    const screen = render(tree());
    const heading = screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" });
    await expect.element(heading).toHaveAttribute("tabindex", "-1");
    await expect.element(heading).toHaveAttribute("data-focus-name");
    const card = heading.element().closest("[data-focus]");
    expect(card).not.toBeNull();
    expect(card?.getAttribute("aria-labelledby")).toBe(heading.element().id);
  });

  it("shows the app's own content in the card", async () => {
    const screen = render(tree({ renderFocus: (p) => <p data-testid="own">Γεννήθηκε το {p.born}</p> }));
    const own = screen.getByTestId("own");
    await expect.element(own).toHaveTextContent("Γεννήθηκε το 1952");
    expect(own.element().closest("[data-focus]")).not.toBeNull();
  });

  /** The test family with a photo for Γιάννης, whose card is at the top of his tree. */
  const withPhoto = (photo: string) => ({
    ...input,
    people: input.people.map((someone) => (someone.id === "yiannis" ? { ...someone, photo } : someone)),
  });

  it("shows the person's photo", async () => {
    // A one-pixel GIF.
    const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    const screen = render(tree({ data: withPhoto(gif), focus: "yiannis" }));
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const avatar = screen.container.querySelector(".ft-focus-avatar")!;
    const image = avatar.querySelector("img")!;
    await expect.poll(() => image.complete && image.naturalWidth > 0).toBe(true);
    expect(avatar.querySelector("img")).toBe(image);
    expect(avatar.textContent).toBe("");
  });

  it("shows the person's initials when their photo does not load", async () => {
    const screen = render(tree({ data: withPhoto("/no-such-photo.jpg"), focus: "yiannis" }));
    await expect.element(screen.getByRole("heading", { level: 2 })).toBeVisible();
    const avatar = screen.container.querySelector(".ft-focus-avatar")!;
    await expect.poll(() => avatar.textContent).toBe("ΓΠ");
    expect(avatar.querySelector("img")).toBeNull();
  });

  it("lists a spouse as a link, with the wedding", async () => {
    const screen = render(tree({ focus: "giorgis" }));
    await expect.element(screen.getByRole("heading", { level: 3, name: "Σύζυγος" })).toBeVisible();
    const chip = screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ });
    await expect.element(chip).toHaveAttribute("href", "#/maria");
    await expect.element(chip).toHaveTextContent("γάμος 1948");
  });

  it("says so when no relatives are recorded", async () => {
    const data = { ...input, people: [...input.people, person("solon", "Σόλων", "male", 1930)] };
    const screen = render(tree({ data, focus: "solon" }));
    await expect.element(screen.getByText(el.noRelatives)).toBeVisible();
    screen.rerender(tree({ data, focus: "nikos" }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeVisible();
    expect(screen.getByText(el.noRelatives).query()).toBeNull();
  });
});

describe("opening someone", () => {
  it("calls onOpen on a plain click, instead of following the link", async () => {
    const onOpen = vi.fn();
    const screen = render(tree({ focus: "giorgis", onOpen }));
    const chip = screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ });
    expect(await prevented(() => userEvent.click(chip))).toBe(true);
    // Inside a view transition, which calls it a frame later.
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledExactlyOnceWith("maria"));
  });

  it.each([
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
  ])("lets a click with %s follow the link (a new tab or window)", async (_, modifier) => {
    const onOpen = vi.fn();
    const screen = render(tree({ focus: "giorgis", onOpen }));
    const chip = screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ });
    await expect.element(chip).toBeVisible();
    expect(await prevented(dispatchClick(chip.element(), modifier))).toBe(false);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("lets every click follow the link without onOpen", async () => {
    const screen = render(tree({ focus: "giorgis" }));
    const chip = screen.getByRole("link", { name: /^Μαρία Παπαδόπουλος/ });
    await expect.element(chip).toBeVisible();
    expect(await prevented(dispatchClick(chip.element()))).toBe(false);
  });
});

describe("odd data", () => {
  it("draws an empty region for an unknown person, and the card once the person is known", async () => {
    const screen = render(tree({ focus: "nobody" }));
    const region = screen.getByRole("region", { name: "Γενεαλογικό δέντρο: nobody" });
    await expect.element(region).toBeInTheDocument();
    expect(region.element().querySelector("[data-focus], a")).toBeNull();
    screen.rerender(tree({ focus: "nikos" }));
    await expect.element(screen.getByRole("heading", { level: 2, name: "Νίκος Παπαδόπουλος" })).toBeVisible();
  });

  it("draws an empty region for empty data", async () => {
    const screen = render(tree({ data: { people: [] } }));
    const region = screen.getByRole("region", { name: "Γενεαλογικό δέντρο: nikos" });
    await expect.element(region).toBeInTheDocument();
    expect(region.element().querySelector("[data-focus], a")).toBeNull();
  });

  it("links a person with no name by their id, even one that is not a CSS identifier", async () => {
    const odd = 'a"b c';
    const data: FamilyInput<Person> = {
      people: [person("nikos", "Νίκος", "male", 1952), { id: odd, sex: "female" }],
      unions: [{ a: "nikos", b: odd }],
    };
    const onOpen = vi.fn();
    const screen = render(
      <div style={{ width: "1280px" }}>
        <FamilyTree data={data} focus="nikos" locale={el} href={(id) => `#/${id}`} onOpen={onOpen} />
      </div>,
    );
    const link = screen.getByRole("link", { name: odd, exact: true });
    await expect.element(link).toHaveAttribute("href", `#/${odd}`);
    await expect.element(link.getByText(odd, { exact: true })).toBeVisible();
    expect(await prevented(() => userEvent.click(link))).toBe(true);
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledExactlyOnceWith(odd));
  });

  it("gives two trees on one page no duplicate ids", async () => {
    const screen = render(
      <>
        {tree({ focus: "giorgis" })}
        {tree({ focus: "giorgis" })}
      </>,
    );
    await expect.element(screen.getByRole("heading", { level: 2 }).nth(1)).toBeVisible();
    const ids = [...screen.container.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(new Set(ids).size).toBe(ids.length);
    for (const card of screen.container.querySelectorAll("[data-focus]")) {
      expect(card.getAttribute("aria-labelledby")).toBe(card.querySelector("[data-focus-name]")?.id);
    }
  });
});
