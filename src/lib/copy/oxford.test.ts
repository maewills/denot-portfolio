// @vitest-environment node
/**
 * The Oxford comma, always (docs/site-copy.md, "The Oxford comma"): every
 * list of three or more in the code's words puts a comma before its last
 * "and" or "or". The check is a reader's heuristic (oxford.ts), so a pair
 * that only sits after a comma ("open and click rates") is let stand below,
 * by its slot and its words, each with the reason it is not a list.
 */
import { describe, expect, it } from "vitest";

import { missingOxfordCommas } from "./oxford";
import { DEFAULT_COPY } from "./site-copy";

describe("missingOxfordCommas", () => {
  it.each([
    ["apps, websites and digital worlds", "apps, websites and digital"],
    ["Swim, Roll and Jump", "Swim, Roll and Jump"],
    ["clicks, scrolling or approximate location.", "clicks, scrolling or approximate"],
    ["Founder, Builder, Designer & Artist", "Founder, Builder, Designer & Artist"],
    ["Product, UX and Web Designer", "Product, UX and Web Designer"],
    ["She designs, builds and ships.", "She designs, builds and ships"],
  ])("finds the miss in %j", (text, near) => {
    const found = missingOxfordCommas(text);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(near);
  });

  it.each([
    "apps, websites, and digital worlds",
    "Swim, Roll, and Jump",
    "Founder, Builder, Designer, & Artist",
    "salt and pepper",
    "In 2011, I lived and worked in the Bay Area.",
    "A home page, with Register and Donate buttons.",
    "Made with care. Words and pictures by hand.",
    "First, read: tea and toast.",
    "Ghost Mode, a campaign that ran for a year, and the resource library",
    "",
  ])("lets %j stand", (text) => {
    expect(missingOxfordCommas(text)).toEqual([]);
  });

  it("finds every miss in a longer text", () => {
    expect(missingOxfordCommas("Red, green and blue. Cats, dogs or fish.")).toHaveLength(2);
  });
});

/**
 * A comma, then a pair that is not the end of a list: the slot, the pair's
 * words as the check reports them, and why it stands.
 */
const NOT_A_LIST: ReadonlyArray<readonly [slot: string, words: string, reason: string]> = [
  ["xd.cat.alt", "lying down and looking up", "an aside about the cat, not a list"],
  ["support.ui.aside", "consider buying me a coffee or sponsoring a project", "an address to the reader, then two ways to help: not a list of three"],
  ["art.drawing.1.alt", "ink and coloured pencil", "a pair, after an aside"],
  ["book.project.deadgoodclub.approach", "AI and media-literacy", "one item, a library of two subjects"],
  ["book.project.how-to-puzzle-out-ai-writing.approach", "the em dash and the typewriter", "one item in an asyndetic list, as the Notion row has it"],
  ["book.project.how-to-puzzle-out-ai-writing.decision.1", "human or machine", "an aside, a pair"],
  ["book.project.mobilefreemondays.description", "posters and guides", "one item: printable posters and guides"],
  ["book.project.repothem.outcome.1", "copy or fork", "a pair after an aside"],
  ["book.project.repothem.outcome.2", "Shopify or Printify", "one item: a Shopify or Printify shop window"],
  ["profile.knowsAbout", "Service and journey mapping", "one item in a list of skills"],
  ["cv.job.2.summary.2", "Ghost Mode and Mobile Free Mondays", "an aside naming the two campaigns"],
  ["cv.job.3.summary.2", "22% and certification", "a pair: engagement and certification"],
  ["cv.job.4.summary.2", "designed and maintained", "a pair of verbs after the list"],
  ["cv.early.1.summary.2", "open and click rates", "one item: open and click rates"],
  ["cv.skill.1.detail", "inclusive and accessible UX", "one item in a list of skills"],
  ["cv.skill.2.detail", "Exceed and Cornerstone", "a pair, after including"],
  ["cv.skill.2.detail", "curriculum and assessment", "one item in a list of skills"],
  ["cv.work.7.summary", "decorate and play", "a pair of verbs after an aside"],
  ["portfolio.entry.learn-chromebook.summary", "tracked and shown", "one item: the way progress is tracked and shown"],
  ["art.section.youtube.body.3", "binaural beats and healing frequencies", "one item in a list whose first item is a list"],
  ["services.offer.website.body", "work and connected", "a pair after an aside"],
  ["services.small.2", "details and the atmosphere", "a pair after an aside"],
  ["services.why.body", "designed and built", "a pair of verbs after an aside"],
];

describe("the code's words use the Oxford comma", () => {
  const misses = Object.entries(DEFAULT_COPY).flatMap(([slot, words]) =>
    missingOxfordCommas(String(words)).map((near) => ({ slot, near })),
  );
  const standing = ({ slot, near }: { slot: string; near: string }) =>
    NOT_A_LIST.some(([s, w]) => s === slot && near.includes(w));

  it("every list of three or more has its comma", () => {
    expect(misses.filter((miss) => !standing(miss))).toEqual([]);
  });

  it("every pair let stand is still in the words", () => {
    const stale = NOT_A_LIST.filter(([slot, w]) => !misses.some((m) => m.slot === slot && m.near.includes(w)));
    expect(stale.map(([slot, w]) => `${slot}: ${w}`)).toEqual([]);
  });
});
