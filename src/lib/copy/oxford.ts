/**
 * The Oxford comma: the site's words always put a comma before the "and" or
 * "or" that ends a list of three or more ("apps, websites, and digital
 * worlds"). This is the owner's rule for every word on the site, in the code
 * and in Notion alike (docs/site-copy.md, "The Oxford comma").
 *
 * `missingOxfordCommas` finds the likely misses in a piece of text: a comma,
 * a short item, then "and", "or" or "&" with no comma before it ("A, B and
 * C"). It is a reader's check, not a grammar: a comma before a clause ("In
 * 2011, I lived and worked") is passed over by the words a clause starts
 * with, and an appositive ("a cat with amber eyes, lying down and looking
 * up") can still read as a list, so the test that runs it over the code's
 * words (oxford.test.ts) names the few it lets stand, each with its reason.
 */

/** A list's last item is short: a word or a few. Longer, it is a clause. */
const MAX_ITEM_WORDS = 5;

/**
 * Words that start a clause or a phrase after a comma, not a list item: a
 * pronoun, a conjunction, a relative word or a preposition. "In 2011, I lived
 * and worked" and "with Register and Donate buttons" are not lists.
 */
const NOT_AN_ITEM = new Set(
  [
    "i", "we", "you", "she", "he", "it", "they", "this", "that", "these", "those", "there",
    "which", "who", "whom", "whose", "where", "when", "while", "whether", "what", "how", "why",
    "then", "so", "but", "yet", "because", "since", "though", "although", "if", "unless", "until",
    "and", "or", "nor", "both", "either", "neither", "not", "no", "each", "every",
    "from", "for", "with", "without", "by", "to", "in", "on", "at", "of", "into", "onto", "as",
    "about", "after", "before", "over", "under", "through", "between", "among", "like", "via",
    "is", "are", "was", "were", "be", "been", "has", "have", "had", "do", "does", "did",
    "can", "could", "will", "would", "may", "might", "must", "should", "shall",
    "including", "such", "plus", "even", "also", "just", "only", "please",
  ],
);

/** Where a sentence or a clause stops, so a list never runs across one. */
const STOP = /[.;:!?()\[\]{}"“”\n]/;

/** ", item and next" with no comma before "and", "or" or "&". */
const CANDIDATE = /,\s+([^,]+?)\s+(and|or|&)\s+(\S)/g;

/**
 * Each place in `text` that reads as a list of three or more without the
 * Oxford comma, as the words around it ("clicks, scrolling and approximate").
 * Empty when there is none.
 */
export function missingOxfordCommas(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(CANDIDATE)) {
    const item = match[1];
    if (STOP.test(item)) continue;
    const words = item.trim().split(/\s+/);
    if (words.length > MAX_ITEM_WORDS) continue;
    if (NOT_AN_ITEM.has(words[0].toLowerCase().replace(/[’']s$/, ""))) continue;
    // the item before the comma must be there too, in the same clause
    const before = text.slice(0, match.index);
    const start = Math.max(...[...before.matchAll(new RegExp(STOP.source, "g"))].map((m) => (m.index ?? -1) + 1), 0);
    const first = before.slice(start).split(",").pop()?.trim() ?? "";
    if (!first) continue;
    const end = match.index + match[0].length;
    found.push(text.slice(Math.max(start, match.index - 40), end + 20).trim());
  }
  return found;
}
