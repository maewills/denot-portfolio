/**
 * Links' Page row: its body read as the Links page's buttons, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { BIO_LINKS } from "@/lib/site/links";
import { bioLinksWithWords, linkKey } from "@/lib/copy/links";
import type { SiteCopy } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import { li, type NewBlock } from "./body-blocks";
import { pageWordsCollector, linesOf, matchByName, namesOf, type PageBody, type PageWords } from "./page-lines";
import { labelLine, splitLabel } from "./field-lines";
import { sortSections, type OwnPage, type OwnPart } from "./page-own";

const LINKS_PARTS: OwnPart<"links">[] = [{ part: "links", slot: "links.ui.nav", also: ["Links", "Buttons"] }];

/** A line that only marks where the newest Field Note goes ("[Latest]"): not a button. */
export const isLatestMark = (text: string) => /^\s*\[\s*latest\s*\]\s*$/i.test(text);

/**
 * A Links body's slots: each list item a button, "Label: note", in the
 * opening words or under a Links heading, each matched to the site's by its
 * name (its slot's Site Copy label or the code's). Paragraphs are notes to
 * herself, and a "[Latest]" item marks the newest Field Note's place, which
 * the page adds itself.
 */
function linksWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put } = pageWordsCollector();
  const { known } = sortSections(body, LINKS_PARTS, copy);
  const buttons = [...linesOf(body.opening), ...linesOf(known.links)].filter((line) => line.item && !isLatestMark(line.text));
  const said = buttons.map((line) => splitLabel(line.text));
  matchByName(
    said.map(([name]) => name),
    BIO_LINKS.map((link) => namesOf(copy, linkKey(link.slot, "label"))),
  ).forEach((at, j) => {
    if (at === undefined) return;
    const { slot } = BIO_LINKS[at];
    put(linkKey(slot, "label"), said[j][0], buttons[j]);
    put(linkKey(slot, "note"), said[j][1], buttons[j]);
  });
  return words;
}

// ---------------------------------------------------------------- writing

const linksBlocks = (t: T): NewBlock[] => bioLinksWithWords(t).map((link) => li(labelLine(link.label, link.note)));

/** The Links page, as ./page-body.ts reads and writes it. */
export const LINKS_PAGE: OwnPage = { words: linksWords, blocks: linksBlocks, slots: ["links."] };
