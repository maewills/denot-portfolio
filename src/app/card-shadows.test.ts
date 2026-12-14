// @vitest-environment node
/**
 * The owner's rule: no drop shadows, but for the storybook (the home page's
 * Selected Work book, Folio.module.css) and the Field Notes cards, which are
 * drawn as its pages and cast exactly its shadow, at rest and pointed at.
 * The Sponsor page's slips are drawn on the same paper with only the page's
 * own shading inside them (an inset shadow), and a slip a link lands on
 * (:target) is marked by its sprigs, not by a line or a glow round it.
 */
import { describe, expect, it } from "vitest";

import { stylesheet } from "@/test/css";

/** Every box-shadow set by a rule whose selector matches `pattern`. */
function shadows(sheet: string, pattern: RegExp): { selector: string; value: string }[] {
  const found: { selector: string; value: string }[] = [];
  stylesheet(sheet).walkRules((rule) => {
    if (!pattern.test(rule.selector)) return;
    rule.each((child) => {
      if (child.type === "decl" && child.prop === "box-shadow") found.push({ selector: rule.selector.replace(/\s+/g, " "), value: child.value.replace(/\s+/g, " ").trim() });
    });
  });
  return found;
}

/** A shadow's layers that are cast under the box, not shaded inside it. */
const cast = (value: string) =>
  value
    .split(/,(?![^(]*\))/)
    .map((layer) => layer.trim())
    .filter((layer) => layer !== "none" && !layer.startsWith("inset"));

/** The declarations of the rule written for exactly `selector` in `sheet`. */
function rule(sheet: string, selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  stylesheet(sheet).walkRules((node) => {
    if (node.selector !== selector || node.parent?.type !== "root") return;
    node.each((child) => {
      if (child.type === "decl") out[child.prop] = child.value;
    });
  });
  return out;
}

describe("the shadows cards cast", () => {
  const book = shadows("src/components/folio/Folio.module.css", /^\.book$/);

  it("gives the Field Notes cards the storybook's own shadow, and no other, pointed at or not", () => {
    expect(book).toHaveLength(1);
    const cards = shadows("src/app/globals.css", /\.fn-card-link\b/);
    expect(cards.length).toBeGreaterThan(0);
    for (const { selector, value } of cards) {
      expect(cast(value).map((layer) => layer.replace("var(--shade)", "var(--k-40-20-4)")), selector).toEqual(
        cast(book[0].value).map((layer) => layer.replace("var(--shade)", "var(--k-40-20-4)")),
      );
    }
  });

  it("draws the Sponsor slips on the Field Notes cards' paper, casting nothing, with no line round them", () => {
    for (const { selector, value } of shadows("src/app/site-pages.css", /\.pg-sponsor(?![-\w])/)) expect(cast(value), selector).toEqual([]);
    const card = rule("src/app/globals.css", ".fn-card-link");
    const slip = rule("src/app/site-pages.css", ".pg-sponsor");
    expect(card.background).toMatch(/^linear-gradient/);
    expect(slip.background).toBe(card.background);
    expect(slip.border).toBeUndefined();
  });
});
