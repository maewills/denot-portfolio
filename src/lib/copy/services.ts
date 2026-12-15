/**
 * The Services page as Site Copy slots (`services.*`): its title and intro,
 * the three offers, the smaller places to start, the other ways to help, how
 * a project goes, why Denot, and the way to start one. The data file is
 * src/lib/site/services.ts.
 *
 *   services.ui.label, .title, .intro, .who ("For: {who}"), .get ("What you get")
 *   services.offer.<id>.title, .who, .body, .example.label, .example, .more, .note
 *   services.offer.<id>.get.<n>                  what you get, one item each
 *   services.offer.<id>.fact.<n>.label, .value   price, timeline, what is needed
 *   services.small.heading, .intro, services.small.<n>
 *   services.other.heading, services.other.<n>
 *   services.steps.heading, services.steps.<n>
 *   services.why.heading, .body
 *   services.start.heading, .intro, .button
 */
import { OFFERS, SERVICES, type Offer, type ServicesWords } from "@/lib/site/services";
import { itemsOf, slotPath } from "./reader";
import { each, entries, fields, read, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const UI_FIELDS = fields(["label", "title", "intro", "who", "get"]);
const OFFER_FIELDS = fields(["title", "who", "body", "example.label", "example", "more", "note"], ["who", "example.label", "example", "more", "note"]);
const FACT_FIELDS = fields(["label", "value"]);
const SMALL_FIELDS = fields(["heading", "intro"]);
const HEADING_FIELDS = fields(["heading"]);
const WHY_FIELDS = fields(["heading", "body"]);
const START_FIELDS = fields(["heading", "intro", "button"]);

/* Each slot's key, spelled once (./entry-words.ts). An offer's `get` is its items' key without their number. */
const uiKey = (field: FieldOf<typeof UI_FIELDS>) => slotPath("services", "ui", field);
export const offerKey = (id: string, field: FieldOf<typeof OFFER_FIELDS> | "get") => slotPath("services", "offer", id, field);
export const factKey = (id: string, n: number, field: FieldOf<typeof FACT_FIELDS>) => slotPath("services", "offer", id, "fact", n, field);
const partKey = (part: "small" | "other" | "steps" | "why" | "start", field: string) => slotPath("services", part, field);
const listKey = (part: "small" | "other" | "steps") => slotPath("services", part);

/** An offer's words in the shape its slots take: `example.label` for its example's label. */
const offerSlots = (offer: Offer) => ({ ...offer, "example.label": offer.exampleLabel });

/** The Services page (src/lib/site/services.ts), the code's words, into `out`. */
export function writeServicesDefaults(out: PageWordsOut): void {
  writeWords(out, UI_FIELDS, uiKey, SERVICES);
  for (const offer of OFFERS) {
    writeWords(out, OFFER_FIELDS, (field) => offerKey(offer.id, field), offerSlots(offer));
    writeList(out, offerKey(offer.id, "get"), offer.get);
    offer.facts.forEach((fact, i) => writeWords(out, FACT_FIELDS, (field) => factKey(offer.id, i + 1, field), fact));
  }
  writeWords(out, SMALL_FIELDS, (field) => partKey("small", field), SERVICES.small);
  writeList(out, listKey("small"), SERVICES.small.items);
  writeWords(out, HEADING_FIELDS, (field) => partKey("other", field), SERVICES.other);
  writeList(out, listKey("other"), SERVICES.other.items);
  writeWords(out, HEADING_FIELDS, (field) => partKey("steps", field), SERVICES.steps);
  writeList(out, listKey("steps"), SERVICES.steps.items);
  writeWords(out, WHY_FIELDS, (field) => partKey("why", field), SERVICES.why);
  writeWords(out, START_FIELDS, (field) => partKey("start", field), SERVICES.start);
}

/**
 * The Services page, with its words from `t`. An offer's optional lines show
 * only when they have words (a ticked row left blank takes one off), its
 * list of what you get and its facts are as many as the reader has (a row
 * past the code's last adds one), and a fact with no label is left out.
 */
export function servicesWithWords(t: Read): ServicesWords {
  return {
    ...readWords(UI_FIELDS, (field) => t(uiKey(field))),
    offers: OFFERS.map((offer) => {
      const words = readWords(OFFER_FIELDS, (field) => read(t, offerKey(offer.id, field)));
      return {
        id: offer.id,
        title: words.title,
        body: words.body,
        ...(words.who ? { who: words.who } : {}),
        ...(words.example ? { example: words.example, exampleLabel: words["example.label"] ?? "" } : {}),
        ...(words.more ? { more: words.more } : {}),
        ...(words.note ? { note: words.note } : {}),
        get: itemsOf(t, offerKey(offer.id, "get"), offer.get.length),
        facts: entries(t, offer.facts.length, (n) => factKey(offer.id, n, "label"))
          .map((n) => readWords(FACT_FIELDS, (field) => read(t, factKey(offer.id, n, field))))
          .filter((fact) => fact.label && fact.value),
      };
    }),
    small: { ...readWords(SMALL_FIELDS, (field) => t(partKey("small", field))), items: each(t, listKey("small"), SERVICES.small.items) },
    other: { ...readWords(HEADING_FIELDS, (field) => t(partKey("other", field))), items: each(t, listKey("other"), SERVICES.other.items) },
    steps: { ...readWords(HEADING_FIELDS, (field) => t(partKey("steps", field))), items: each(t, listKey("steps"), SERVICES.steps.items) },
    why: readWords(WHY_FIELDS, (field) => t(partKey("why", field))),
    start: readWords(START_FIELDS, (field) => t(partKey("start", field))),
  };
}
