import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { el } from "../locales/el";
import { input } from "../testing/fixtures";
import { FamilyTree } from "./FamilyTree";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("on the server", () => {
  it("renders the empty region, named after the person, without warnings", () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    const html = renderToString(<FamilyTree data={input} focus="nikos" locale={el} href={(id) => `#/${id}`} />);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Γενεαλογικό δέντρο: Νίκος Παπαδόπουλος"');
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
