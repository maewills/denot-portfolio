import { describe, expect, it } from "vitest";

import { allRules, styleOf, stylesheet } from "@/test/css";

// The owner chose a pumpkin outline on every paper slip (14 December 2026),
// over a dark one and over one on the picture slips alone.
describe("the Links page's paper slips", () => {
  const links = stylesheet("src/app/links/links.css");

  it("are each outlined in pumpkin, the site's accent", () => {
    expect(styleOf(links, ".bio-link").border).toBe("1.5px solid var(--color-pumpkin)");
  });

  it("leave the dark See my work slip without an outline", () => {
    expect(styleOf(links, ".bio-link-featured").border).toBe("0");
  });

  it("keep the outline the same under the mouse, and cast no shadow", () => {
    for (const { selector, declarations } of allRules(links)) {
      if (!selector.includes(".bio-link")) continue;
      expect(Object.keys(declarations).filter((p) => p.startsWith("border") && selector.includes(":hover")), selector).toEqual([]);
      expect(declarations["box-shadow"] ?? "none", selector).toMatch(/^(none|0)$/);
    }
  });
});
