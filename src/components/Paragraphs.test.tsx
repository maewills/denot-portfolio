/**
 * Words that may run to several paragraphs (src/components/Paragraphs.tsx):
 * one <p> for each, split at blank lines, a <br> for each single line break.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Lines, Paragraphs } from "./Paragraphs";

const draw = (text: string, className?: string) => renderToStaticMarkup(<Paragraphs text={text} className={className} />);

describe("Paragraphs", () => {
  it("draws one paragraph for words with no blank line, a single line break a <br> inside it", () => {
    expect(draw("One line\nand the next")).toBe("<p>One line<br/>and the next</p>");
  });

  it("splits at blank lines, however many, trimming each paragraph", () => {
    expect(draw("  First.  \n\nSecond.\n\n\n\nThird.\n")).toBe("<p>First.</p><p>Second.</p><p>Third.</p>");
  });

  it("splits where a Site Copy row's Text has a blank line, as typed in Notion", () => {
    const typed =
      "The question at the heart of my work is this?\n\nIt is an urgent question.\n\nThat crossroads is where I work.\n\nFifteen years across product design.";
    expect(draw(typed, "pg-body")).toBe(
      '<p class="pg-body">The question at the heart of my work is this?</p>' +
        '<p class="pg-body">It is an urgent question.</p>' +
        '<p class="pg-body">That crossroads is where I work.</p>' +
        '<p class="pg-body">Fifteen years across product design.</p>',
    );
  });

  it("counts a line of only spaces, and Windows line ends, as a blank line", () => {
    expect(draw("A\n \t \nB")).toBe("<p>A</p><p>B</p>");
    expect(draw("A\r\n\r\nB\r\nC")).toBe("<p>A</p><p>B<br/>C</p>");
  });

  it("drops paragraphs that are only space, and draws nothing for no words", () => {
    expect(draw("A\n\n   \n\nB")).toBe("<p>A</p><p>B</p>");
    expect(draw("")).toBe("");
    expect(draw("\n\n  \n\n")).toBe("");
  });

  it("gives every paragraph the class and any other prop", () => {
    expect(draw("A\n\nB", "lede")).toBe('<p class="lede">A</p><p class="lede">B</p>');
    expect(renderToStaticMarkup(<Paragraphs text={"A\n\nB"} data-enter="" />)).toBe('<p data-enter="">A</p><p data-enter="">B</p>');
  });

  it("escapes the words", () => {
    expect(draw("<b>bold</b>")).toBe("<p>&lt;b&gt;bold&lt;/b&gt;</p>");
  });
});

describe("Lines", () => {
  it("draws a <br> for each line break, trimming each line, and words with none as they are", () => {
    expect(renderToStaticMarkup(<Lines text={"Line one  \n  line two\nthree"} />)).toBe("Line one<br/>line two<br/>three");
    expect(renderToStaticMarkup(<Lines text="One line" />)).toBe("One line");
  });
});
