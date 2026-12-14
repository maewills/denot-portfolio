import { describe, expect, it } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import { BIO_LINKS } from "@/lib/site/links";
import type { NewBlock } from "./body-blocks";
import type { PageBody, PageSection } from "./page-lines";
import { LINKS_PAGE } from "./page-links";

const section = (name: string, lines: [string, boolean][] = []): PageSection => ({ name, lines: lines.map(([text, item]) => ({ text, item })), entries: [] });
const body = (opening: [string, boolean][], ...sections: PageSection[]): PageBody => ({ opening: section("", opening), sections });
const textOf = (b: NewBlock) => (b[b.type] as { rich_text: { text: { content: string } }[] }).rich_text.map((r) => r.text.content).join("");

describe("LINKS_PAGE.words", () => {
  it("reads each list item as a button, matched to the site's by its label", () => {
    const { slots } = LINKS_PAGE.words(body([["About me: Updated this month", true]]), {});
    expect(slots).toEqual({ "links.item.3.label": "About me", "links.item.3.note": "Updated this month" });
  });

  it("gives each button its own slot, wherever the code puts it, so a move hands no button another's words", () => {
    // Say hello is fifth on the page and keeps slot 7; Sponsor, sixth, keeps 8
    const { slots } = LINKS_PAGE.words(body([["Say hello: Write", true], ["Sponsor my work: Coffee", true]]), {});
    expect(slots).toEqual({ "links.item.7.label": "Say hello", "links.item.7.note": "Write", "links.item.8.label": "Sponsor my work", "links.item.8.note": "Coffee" });
    expect(new Set(BIO_LINKS.map((link) => link.slot)).size).toBe(BIO_LINKS.length);
  });

  it("reads a [Latest] line as the newest Field Note's place, never a button, however it is written", () => {
    for (const mark of ["[Latest]", "[ latest ]", "[LATEST]"]) {
      const { slots } = LINKS_PAGE.words(body([["See my work: Opening", true], [mark, true], ["Portfolio: x", true]]), {});
      expect(Object.values(slots), mark).not.toContain(mark);
      // the line after it takes the place it is at, as if the mark were not there
      expect(slots["links.item.3.label"], mark).toBe("Portfolio");
    }
  });

  it("reads buttons under a Links heading too, after the opening's", () => {
    const { slots } = LINKS_PAGE.words(body([["See my work: Opening", true]], section("Buttons", [["about me: Who I am", true]])), {});
    expect(slots["links.item.1.note"]).toBe("Opening");
    expect(slots["links.item.3.label"]).toBe("about me");
    expect(slots["links.item.3.note"]).toBe("Who I am");
  });

  it("takes paragraphs as notes to herself, never buttons", () => {
    expect(LINKS_PAGE.words(body([["My CV: a note", false]]), {}).slots).toEqual({});
  });

  it("takes a button no name matches for the one at its place, renamed", () => {
    const { slots } = LINKS_PAGE.words(body([["Portfolio: Everything", true]]), {});
    expect(slots).toEqual({ "links.item.1.label": "Portfolio", "links.item.1.note": "Everything" });
  });

  it("matches a button by its Site Copy label, leaving out one whose place that takes", () => {
    const { slots } = LINKS_PAGE.words(body([["Other: x", true], ["Who I am: PDF too", true]]), { "links.item.3.label": "Who I am" });
    expect(slots["links.item.3.note"]).toBe("PDF too");
    expect(slots["links.item.1.label"]).toBe("Other");
    const moved = LINKS_PAGE.words(body([["Who I am: PDF too", true], ["Other: x", true]]), { "links.item.3.label": "Who I am" }).slots;
    expect(moved["links.item.3.label"]).toBe("Who I am");
    expect(Object.values(moved)).not.toContain("Other");
  });

  it("leaves a note slot empty when the line has no note, and gives no lists", () => {
    const words = LINKS_PAGE.words(body([["About me", true]]), {});
    expect(words.slots).toEqual({ "links.item.3.label": "About me" });
    expect(words.lists).toEqual({});
  });

  it("ignores buttons under a heading it does not know", () => {
    expect(LINKS_PAGE.words(body([], section("Other things", [["My CV: x", true]])), {}).slots).toEqual({});
  });
});

describe("LINKS_PAGE.blocks", () => {
  it("writes one bullet per button, `label: note`, in the site's order", () => {
    const blocks = LINKS_PAGE.blocks(makeT(resolveCopy({}, LINKS_PAGE.slots)));
    expect(blocks).toHaveLength(BIO_LINKS.length);
    expect(blocks.every((b) => b.type === "bulleted_list_item")).toBe(true);
    expect(textOf(blocks[1])).toBe("About me: Founder, builder, designer, artist");
  });

  it("writes Site Copy's words, and they read back to the same slots", () => {
    const copy = { "links.item.3.note": "Reworded" };
    const blocks = LINKS_PAGE.blocks(makeT(resolveCopy(copy, LINKS_PAGE.slots)));
    expect(textOf(blocks[1])).toBe("About me: Reworded");
    const lines = blocks.map((b): [string, boolean] => [textOf(b), true]);
    expect(LINKS_PAGE.words(body(lines), copy).slots["links.item.3.note"]).toBe("Reworded");
  });

  it("is read from the links slots", () => {
    expect(LINKS_PAGE.slots).toEqual(["links."]);
  });
});
