import { describe, expect, it } from "vitest";

import type { FieldNote } from "@/lib/notion/rows";
import { notePathTitled } from "./titled";

const note = (title: string, slug: string, over: Partial<FieldNote> = {}): FieldNote => ({
  id: `id-${slug}`,
  title,
  slug,
  description: "",
  date: "2026-07-20",
  created: "2026-07-20T00:00:00.000Z",
  lastEdited: "2026-11-27T10:00:00.000Z",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});

const NOW = new Date("2026-12-13T12:00:00Z");
const NOTES = [
  note("Why Learning Experiences Should Be Designed Like Real World Spaces", "learning-experiences-designed-like-real-world-spaces"),
  note("Designing for Attention and Curiosity Online", "designing-for-attention-and-curiosity-online"),
  note("Not Out Yet", "not-out-yet", { date: "2027-01-01" }),
];

describe("a Field Note found by its title", () => {
  it("is the live note of that title, whatever its case, spacing or closing full stop", () => {
    expect(notePathTitled(NOTES, "Designing for Attention and Curiosity Online", NOW)).toBe("/field-notes/designing-for-attention-and-curiosity-online");
    expect(notePathTitled(NOTES, "  why learning experiences should be designed  like real world spaces. ", NOW)).toBe(
      "/field-notes/learning-experiences-designed-like-real-world-spaces",
    );
  });

  it("is nothing for a title no live note has: one renamed, one not yet out, or none", () => {
    expect(notePathTitled(NOTES, "Designing for Attention", NOW)).toBeUndefined();
    expect(notePathTitled(NOTES, "Not Out Yet", NOW)).toBeUndefined();
    expect(notePathTitled(NOTES, "", NOW)).toBeUndefined();
    expect(notePathTitled([], "Designing for Attention and Curiosity Online", NOW)).toBeUndefined();
  });
});
