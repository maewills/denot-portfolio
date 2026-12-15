/**
 * Services (src/app/services, at /services): what Denot makes for clients,
 * what each costs and how a project goes. Every word here is the code's
 * fallback for a Site Copy slot (`services.*`, src/lib/copy/services.ts):
 * Notion's words, where a row has them, are what the page shows.
 *
 * The page's shape stays here: the three offers in their order, which of
 * them names a piece of work (each linked to its case study by name,
 * `EXAMPLE_WORK`), and where the button writes to (PERSON.email).
 */
import type { Project } from "./project-types";

export const SERVICES_PATH = "/services";

/** A line beside an offer, such as its price: its label and its words. */
export type ServiceFact = { label: string; value: string };

/**
 * One of the three ways to work together. `who` is who it is for, `example`
 * the work it points to (under `exampleLabel`), `more` a line after what you
 * get, and `note` the small print under the facts. Each is optional: an
 * offer without one leaves it out.
 */
export type Offer = {
  id: string;
  title: string;
  who?: string;
  body: string;
  exampleLabel?: string;
  example?: string;
  get: readonly string[];
  more?: string;
  facts: readonly ServiceFact[];
  note?: string;
};

/** The page's words, as the page shows them. A list item that opens with a
 *  sentence (`Website check-up. A focused review...`) shows that sentence as
 *  its name (`runIn`). */
export type ServicesWords = {
  label: string;
  title: string;
  intro: string;
  who: string;
  get: string;
  offers: Offer[];
  small: { heading: string; intro: string; items: string[] };
  other: { heading: string; items: string[] };
  steps: { heading: string; items: string[] };
  why: { heading: string; body: string };
  start: { heading: string; intro: string; button: string };
};

export const OFFERS: readonly Offer[] = [
  {
    id: "website",
    title: "Custom websites",
    who: "small practices, studios, writers, charities, and independent businesses who want a distinctive website they can look after themselves.",
    body: "A website with character, designed around your work and connected to your own Notion workspace. You can edit your copy and publish blog posts in Notion. New features or design changes may still need development work.",
    exampleLabel: "Design example",
    example: "The Dead Good Club is an editorial world I designed and built for my own community and periodical.",
    get: [
      "A custom design shaped around your work, with two rounds of revisions on the direction before the build.",
      "Up to eight pages, connected to your Notion workspace for editing.",
      "Performance and accessibility considered throughout, with WCAG 2.2 AA as the target and keyboard and screen-reader testing included.",
      "Search foundations, including metadata, structured data, and a sitemap, plus an llms.txt file where useful.",
      "Forms, analytics, and newsletter signup connected to your existing tools.",
      "A short handover video you can keep, plus thirty days of fixes after launch.",
    ],
    facts: [
      { label: "Price", value: "from £5,000" },
      { label: "Timeline", value: "typically 6 to 8 weeks" },
      { label: "I need from you", value: "your content, a Notion database, and one person to coordinate feedback and decisions." },
    ],
    note: "Copywriting is quoted separately. Domain, hosting, Notion, and third-party service costs are separate where applicable; I’ll explain what your project needs in the proposal.",
  },
  {
    id: "product",
    title: "Apps and interactive experiences",
    who: "people and organisations with an idea for an app, a useful tool, or an interactive experience.",
    body: "I design and build small digital products, from early prototypes to web apps and interactive tools. That could be a practical tool for your audience, a playful way to explore a subject, or an app built around your idea.",
    exampleLabel: "See it in practice",
    example: "I designed and built Starboard Manifest, my own vision-board app, using AI-assisted development. Sea-Buddies and AI Writing Tells are interactive projects I made to encourage exploration and curiosity.",
    get: [
      "A clear project scope, shaped around your idea, audience, and priorities.",
      "Experience design, including the user journey and a prototype where useful.",
      "A custom-built digital product with the features agreed in your proposal.",
      "Testing and review as the product takes shape, with opportunities for your feedback.",
      "A handover covering how to use and maintain what we’ve made.",
    ],
    facts: [
      { label: "Price", value: "quoted per project" },
      { label: "Timeline", value: "agreed once we’ve worked out the scope" },
      {
        label: "I need from you",
        value: "your idea, who it’s for, any content you already have, and one person to coordinate feedback and decisions.",
      },
    ],
    note: "Hosting, app store, and third-party service costs may apply. I’ll explain what your project needs in the proposal.",
  },
  {
    id: "care",
    title: "Website improvements",
    who: "anyone whose existing site is slow, difficult to use, hard to find, or simply in need of attention.",
    body: "I’ll look at what is making your site harder to use and what can be improved while keeping its character. We can start with a focused check-up, agree a set of fixes, or discuss ongoing support.",
    get: [
      "A review of the agreed areas, which can include performance, accessibility, search, and security headers.",
      "A plain-English summary of the issues I find and recommended next steps.",
      "Agreed fixes implemented if they are included in your proposal, with before and after measurements where practical.",
      "An explanation of anything that needs a larger conversation or rebuild.",
    ],
    more: "I can also review whether content is accessible to search engines and AI assistants, and improve the parts within the agreed scope.",
    facts: [
      {
        label: "Price and timeline",
        value: "A site rescue starts from £1,750 and typically takes 1 to 2 weeks for an agreed scope. A focused check-up, AI visibility work, and ongoing support are quoted separately. I’ll confirm what is possible after reviewing your site.",
      },
      { label: "I need from you", value: "access appropriate to the work, which may include the site, its repository, or hosting." },
    ],
  },
];

/** The rest of the page's words, around the offers. */
export const SERVICES = {
  // the small-caps line over the title, as every page has
  label: "Work with me",
  title: "Services",
  intro:
    "I design and build digital spaces people can explore: websites that are easy to update, small apps, and interactive experiences.\n\nWhether you have an idea you want to bring to life or a site that needs some care, we can find a starting point that fits.",
  // before an offer's `who`; {who} is where it goes
  who: "For: {who}",
  get: "What you get",
  small: {
    heading: "Smaller projects",
    intro: "Not every idea needs a whole new site or app. These are a few smaller places to begin; each is scoped and quoted for what you need.",
    items: [
      "Website check-up. A focused review of key pages, with a prioritised list of improvements. Fixes can be quoted separately.",
      "Landing page or event microsite. A home for a launch, campaign, or event, bringing together the practical details and the atmosphere of what you’re making.",
    ],
  },
  other: {
    heading: "Other services",
    items: [
      "Product and UX design. Research, journey mapping, prototyping, and usability testing for a product you have or an idea you’re exploring.",
      "Learning experience design. Learner research, curriculum, assessment, learning journeys, and platform setup.",
      "Lifecycle email and notifications. Thoughtful messages for the moments people need them, from a first welcome to finding their way back. Email template design options.",
      "Notion website guidance. A practical session or recorded guide to help you look after an existing Notion-powered site.",
      "AI workflows for small teams. Help setting up Claude Code, reusable skills, MCP connections, and the folder structure around them, with documentation your team can keep.",
    ],
  },
  steps: {
    heading: "How it works",
    items: [
      "Tell me about your project. Write with your idea and roughly when you need it.",
      "We agree what you need. We can start in writing, with questions about your audience, content, and goals. If I’m not the right person, I’ll say so.",
      "Receive a proposal. It sets out the scope, price, and timeline. I’ll tell you before doing anything outside the agreed scope.",
      "See the work take shape. You’ll see progress and have opportunities to give feedback.",
      "Get your handover. You’ll have what you need to use and maintain what we’ve made. Your proposal will explain any post-launch fixes or support included.",
    ],
  },
  why: {
    heading: "Why me",
    body: "I’ve spent fifteen years designing digital experiences, including a decade of work for enterprise clients such as Google, PwC, Coca-Cola, Unilever, and Mastercard. More recently, I’ve designed and built products of my own, including an app for iOS, Android, and the web.\n\nI care about the whole experience, from how it looks and feels to how easily people can find their way around. As more vibe-coded designs start to look alike, I want yours to feel unmistakably yours. You’ll work directly with me throughout the project.",
  },
  start: {
    heading: "Start a project",
    intro: "Tell me what you’re imagining and roughly when you need it. We can work out where to start together.",
    // the button's words; it writes to PERSON.email
    button: "hello@denot.app",
  },
} as const;

/**
 * The work an offer's example names, by the words it is named with, each
 * linked to its case study: the book's project by its id
 * (src/lib/site/projects.ts). A name the words no longer hold is simply not
 * linked.
 */
export const EXAMPLE_WORK: Readonly<Record<string, Project["id"]>> = {
  "The Dead Good Club": "deadgoodclub",
  "Starboard Manifest": "starboard",
  "Sea-Buddies": "sea-buddies",
  "AI Writing Tells": "how-to-puzzle-out-ai-writing",
};

/**
 * A list item's name and words: the item's first sentence, when it has a
 * second (`Website check-up. A focused review...`), and the rest. An item of
 * one sentence has no name.
 */
export function runIn(item: string): { name?: string; text: string } {
  const match = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(item.trim());
  return match ? { name: match[1], text: match[2] } : { text: item.trim() };
}

/** Where each of `names` first appears in `text`, in order, none overlapping:
 *  the parts of the words to draw as links, and the parts between. */
export function splitNames(text: string, names: readonly string[]): { text: string; name?: string }[] {
  const found = names
    .map((name) => ({ name, at: text.indexOf(name) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at || b.name.length - a.name.length);
  const parts: { text: string; name?: string }[] = [];
  let from = 0;
  for (const { name, at } of found) {
    if (at < from) continue;
    if (at > from) parts.push({ text: text.slice(from, at) });
    parts.push({ text: name, name });
    from = at + name.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}

/** The currencies a price may be written in, by their sign. */
const CURRENCIES: Readonly<Record<string, string>> = { "£": "GBP", $: "USD", "€": "EUR" };

/** The price a fact's words start from (`from £5,000`, `starts from
 *  £1,750`), for structured data, or undefined when they give none. */
export function lowestPrice(words: string): { amount: number; currency: string } | undefined {
  const match = /\bfrom\s+([£$€])\s?(\d[\d,]*(?:\.\d+)?)/i.exec(words);
  if (!match) return undefined;
  return { amount: Number(match[2].replace(/,/g, "")), currency: CURRENCIES[match[1]] };
}
