import { page, userEvent } from "@vitest/browser/context";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-react";
import "@enikakis99/family-tree/style.css";
import "./style.css";
import { App } from "./App";

// The tree draws as usual, but throws for a file whose person has the id BOOM (a file the tree cannot draw).
vi.mock("@enikakis99/family-tree", async (importOriginal) => {
  const real = await importOriginal<typeof import("@enikakis99/family-tree")>();
  return {
    ...real,
    FamilyTree: (props: Parameters<typeof real.FamilyTree>[0]) => {
      if (props.data.people.some((person) => person.id === "BOOM")) throw new Error("cannot draw");
      return real.FamilyTree(props);
    },
  };
});

beforeEach(async () => {
  history.replaceState(null, "", location.pathname + location.search);
  localStorage.clear();
  await page.viewport(1280, 900);
});

afterEach(() => {
  cleanup();
});

it("brings the sample back, with the hash and a message, when a file cannot be drawn", async () => {
  // React logs a caught render error; this test keeps its output clean.
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    history.replaceState(null, "", "#lang=en");
    const screen = render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await expect.element(screen.getByRole("heading", { level: 2, name: "Δήμος Καρύδας" })).toBeVisible();
    const text = "0 HEAD\n0 @BOOM@ INDI\n1 NAME Νίκος /Παπαδόπουλος/\n1 SEX M\n0 TRLR";
    await userEvent.upload(
      screen.getByLabelText("GEDCOM file"),
      new File([text], "papadopoulos.ged", { type: "text/plain" }),
    );
    await expect
      .element(screen.getByRole("status"))
      .toHaveTextContent("papadopoulos.ged could not be shown, so the sample family is back.");
    await expect.element(screen.getByRole("heading", { level: 2, name: "Δήμος Καρύδας" })).toBeVisible();
    expect(location.hash).toBe("#person=I14&compare=I37&lang=en");
    expect(document.title).toBe("Δήμος Καρύδας · Family tree");
    expect(screen.getByRole("button", { name: "Back to the sample family" }).query()).toBeNull();
  } finally {
    quiet.mockRestore();
  }
});
