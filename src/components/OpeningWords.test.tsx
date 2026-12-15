/**
 * A page's opening words, as About's "In short": the first paragraph the
 * lede, the rest beside the sprig; nothing at all for no words.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OpeningWords } from "./OpeningWords";

const draw = (text: string) => {
  document.body.innerHTML = renderToStaticMarkup(<OpeningWords text={text} />);
};
const texts = (selector: string) => [...document.querySelectorAll(selector)].map((el) => el.textContent);

describe("OpeningWords", () => {
  it("sets the first paragraph as the lede and the rest beside the sprig", () => {
    draw("First words.\n\nSecond.\n\nThird.");
    expect(texts(".pg-opening > p.pg-lede")).toEqual(["First words."]);
    expect(texts(".pg-opening > .sprig-quote > p.pg-body")).toEqual(["Second.", "Third."]);
  });

  it("draws no sprig for one paragraph, and keeps a line break inside it", () => {
    draw("Support the studio.\nKeep going.");
    expect(document.querySelector(".pg-lede")?.innerHTML).toBe("Support the studio.<br>Keep going.");
    expect(document.querySelector(".sprig-quote")).toBeNull();
  });

  it("keeps every paragraph after the lede when given words for beside the sprig", () => {
    document.body.innerHTML = renderToStaticMarkup(<OpeningWords text={"One.\n\nTwo.\n\nThree."} aside="Four." />);
    expect(texts(".pg-opening > p.pg-lede")).toEqual(["One."]);
    expect(texts(".pg-opening > .sprig-quote > p.pg-body")).toEqual(["Two.", "Three.", "Four."]);
  });

  it("draws nothing when there are no words", () => {
    draw("");
    expect(document.body.innerHTML).toBe("");
  });
});
