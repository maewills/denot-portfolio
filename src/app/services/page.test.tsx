/**
 * The Services page: the owner's words as written, each offer with what you
 * get and its facts, the work its examples name linked to their case
 * studies, Notion's words over the code's, the way to start a project, and
 * the page's metadata and structured data.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the page's own frame (nav, footer, motion) is not what is tested here
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> }));

import { OFFERS, SERVICES } from "@/lib/site/services";
import ServicesPage, { generateMetadata } from "./page";

function given(copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, filed: {}, workPictures: {}, artPictures: {}, artOff: [] };
}

async function draw(copy: Record<string, string> = {}) {
  given(copy);
  document.body.innerHTML = renderToStaticMarkup(await ServicesPage());
}

const $ = (selector: string) => document.querySelector(selector);
const $$ = (selector: string) => [...document.querySelectorAll(selector)];
const text = (selector: string) => $$(selector).map((el) => el.textContent?.replace(/\s+/g, " ").trim());
const words = () => document.body.textContent?.replace(/\s+/g, " ") ?? "";

describe("the Services page", () => {
  it("is titled and described as the owner wrote it, at /services", async () => {
    given();
    const meta = await generateMetadata();
    expect(meta.title).toBe("Services | Websites, apps, and digital experiences, Denot London");
    expect(meta.description).toBe("Custom websites, small apps, interactive experiences, and thoughtful site improvements from a London design studio.");
    expect(meta.alternates?.canonical).toBe("/services");
    expect(meta.openGraph?.url).toBe("/services");
  });

  it("opens with its title and both paragraphs of the intro", async () => {
    await draw();
    expect(text("h1")).toEqual(["Services"]);
    // as About's "In short": the first paragraph the lede (its first letter
    // the drop cap), the next beside the sprig
    expect(text(".pg-opening .pg-lede")).toEqual([
      "I design and build digital spaces people can explore: websites that are easy to update, small apps, and interactive experiences.",
    ]);
    expect(text(".pg-opening .sprig-quote .pg-body")).toEqual([
      "Whether you have an idea you want to bring to life or a site that needs some care, we can find a starting point that fits.",
    ]);
  });

  it("numbers the three offers in their order, each a heading the page's outline can find", async () => {
    await draw();
    expect($("ol.sv-offers")).not.toBeNull();
    expect(text(".sv-offer h2")).toEqual(["Custom websites", "Apps and interactive experiences", "Website improvements"]);
    expect($$(".sv-offer").map((el) => el.id)).toEqual(["website", "product", "care"]);
  });

  it("says who each offer is for, only where it says, and lists what you get", async () => {
    await draw();
    expect(text(".sv-offer-who")).toEqual([
      "For: small practices, studios, writers, charities, and independent businesses who want a distinctive website they can look after themselves.",
      "For: people and organisations with an idea for an app, a useful tool, or an interactive experience.",
      "For: anyone whose existing site is slow, difficult to use, hard to find, or simply in need of attention.",
    ]);
    expect(text("#website .sv-get li")).toHaveLength(6);
    expect(text("#product .sv-get li")).toHaveLength(5);
    expect(text("#care .sv-get li")).toEqual(OFFERS[2].get);
    expect(text(".sv-fold-words")).toEqual(["What you get", "What you get", "What you get"]);
  });

  it("gives each What you get row its words and, beside them, the + mark, hidden from a screen reader", async () => {
    await draw();
    expect($$(".sv-fold-button")).toHaveLength(3);
    for (const row of $$(".sv-fold-button")) {
      expect([...row.children].map((child) => child.className)).toEqual(["sv-fold-words", "sv-fold-mark"]);
      expect(row.children[1].getAttribute("aria-hidden")).toBe("true");
      expect(row.textContent).toBe("What you get");
    }
  });

  it("centres Other services, How it works and Why me", async () => {
    await draw();
    for (const id of ["other-ways", "how-it-goes", "why-me"]) {
      expect($(`section[aria-labelledby="${id}"]`)!.classList.contains("sv-centred")).toBe(true);
    }
  });

  it("keeps a line break in what you get as one item, its words in one span beside the numeral", async () => {
    await draw({ "services.offer.care.get.1": "A speed check\nand a written report" });
    const first = $("#care .sv-get li")!;
    expect(first.children).toHaveLength(1);
    expect(first.children[0].tagName).toBe("SPAN");
    expect(first.children[0].querySelectorAll("br")).toHaveLength(1);
  });

  it("folds what you get, and the work it points to, shut behind a button that opens it", async () => {
    await draw();
    const folds = $$(".sv-offer details.sv-fold");
    expect(folds).toHaveLength(3);
    for (const fold of folds) {
      expect(fold.hasAttribute("open")).toBe(false);
      expect(fold.firstElementChild?.tagName).toBe("SUMMARY");
      expect(fold.querySelector(".sv-get")).not.toBeNull();
    }
    expect($("#website details .sv-example")).not.toBeNull();
    // what it costs stays in sight
    expect($("#website details .sv-facts")).toBeNull();
  });

  it("gives each offer's price and timeline as a list of terms", async () => {
    await draw();
    const facts = (id: string) => $$(`#${id} .sv-facts > div`).map((div) => [div.querySelector("dt")?.textContent, div.querySelector("dd")?.textContent]);
    expect(facts("website")).toEqual([
      ["Price and timeline", "A custom website starts from £5,000 and typically takes 6 to 8 weeks."],
    ]);
    expect(facts("product")).toEqual([
      ["Price and timeline", "Apps and interactive experiences are quoted per project, with a timeline agreed once we’ve scoped it."],
    ]);
    expect(facts("care").map(([label]) => label)).toEqual(["Price and timeline"]);
    // no offer says what it needs from the client (the owner took it off, 15 December 2026)
    expect(document.body.textContent).not.toMatch(/I need from you/i);
    expect(facts("care")[0][1]).toContain("A site rescue starts from £1,750");
    // the small print sits under its offer's facts
    expect(text("#website .sv-note")[0]).toMatch(/^Copywriting is quoted separately\./);
    expect(text("#product .sv-note")[0]).toBe("Hosting, app store, and third-party service costs may apply. I’ll explain what your project needs in the proposal.");
    expect(text("#care .sv-offer-body .pg-body").at(-1)).toMatch(/^I can also review whether content is accessible/);
  });

  it("links the work each example names to its case study", async () => {
    await draw();
    const links = (id: string) => $$(`#${id} .sv-example a`).map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links("website")).toEqual([["The Dead Good Club", "/work/deadgoodclub"]]);
    expect(links("product")).toEqual([
      ["Starboard Manifest", "/work/starboard"],
      ["Sea-Buddies", "/work/sea-buddies"],
      ["AI Writing Tells", "/work/how-to-puzzle-out-ai-writing"],
    ]);
    expect(text("#website .sv-example")).toEqual(["Design exampleThe Dead Good Club is an editorial world I designed and built for my own community and periodical."]);
    expect($("#care .sv-example")).toBeNull();
  });

  it("sets each smaller start, other way to help and step with its opening sentence as its name", async () => {
    await draw();
    expect(text(".sv-card .sv-item-name")).toEqual(["Website check-up.", "Landing page or event microsite."]);
    expect(text(".sv-reading-item .sv-item-name")).toEqual([
      "Product and UX design.",
      "Learning experience design.",
      "Lifecycle email and notifications.",
      "Notion website guidance.",
      "AI workflows for small teams.",
    ]);
    // each name keeps its own words under it, inside its own line, read once
    expect(text(".sv-reading-item .sv-stop")).toEqual([".", ".", ".", ".", "."]);
    expect(text(".sv-reading-item .sv-item-text")).toHaveLength(5);
    expect(text(".sv-reading-item .sv-item-text")[3]).toContain("A practical session or recorded guide");
    expect($(".sv-reading-captions")).toBeNull();
    expect($("ol.sv-steps")).not.toBeNull();
    expect(text(".sv-step .sv-item-name")).toEqual(["Tell me about your project.", "We agree what you need.", "Receive a proposal.", "See the work take shape.", "Get your handover."]);
    expect(text(".sv-step .sv-item-text")[1]).toBe(
      "We can start in writing, with questions about your audience, content, and goals. If I’m not the right person, I’ll say so.",
    );
  });

  it("keeps one paragraph about caring for the whole experience in Why me", async () => {
    await draw();
    expect(text(".sv-why p")).toEqual(SERVICES.why.body.split("\n\n"));
    expect(words().match(/I care about the whole experience/g)).toHaveLength(1);
  });

  it("ends with a button that writes to hello@denot.app, counted where it was pressed", async () => {
    await draw();
    const button = $(".sv-start a.btn-primary");
    expect(button?.getAttribute("href")).toBe("mailto:hello@denot.app");
    expect(button?.textContent).toBe("hello@denot.app");
    expect(button?.closest("[data-track-location]")?.getAttribute("data-track-location")).toBe("services");
    expect(text(".sv-start h2")).toEqual(["Start a project"]);
  });

  it("says Notion's words over the code's, and leaves out what a ticked row leaves blank", async () => {
    await draw({
      "services.offer.website.title": "A website, from Notion",
      "services.offer.website.fact.1.value": "from £6,000",
      "services.offer.website.note": "",
      "services.offer.product.example": "",
      "services.other.5": "",
      "services.steps.6": "We keep in touch. A note now and then.",
    });
    expect(text("#website h2")).toEqual(["A website, from Notion"]);
    expect($("#website .sv-facts dd")?.textContent).toBe("from £6,000");
    expect($("#website .sv-note")).toBeNull();
    expect($("#product .sv-example")).toBeNull();
    expect(text(".sv-reading-item")).toHaveLength(4);
    expect(text(".sv-step .sv-item-name").at(-1)).toBe("We keep in touch.");
  });

  it("sets a one-sentence line of Other services as its own label, with no words under it", async () => {
    await draw({ "services.other.2": "Workshops on request" });
    expect(text(".sv-reading-item")[1]).toBe("Workshops on request");
    expect($$(".sv-reading-item")[1].querySelector(".builds-words")?.textContent).toBe("Workshops on request");
    expect($$(".sv-reading-item")[1].querySelector(".sv-item-text")).toBeNull();
  });

  it("tells search engines its trail and the three services, with the prices it gives", async () => {
    await draw();
    const data = $$('script[type="application/ld+json"]').map((s) => JSON.parse(s.textContent ?? "{}"));
    const trail = data.find((d) => d["@type"] === "BreadcrumbList");
    expect(trail.itemListElement.map((step: { name: string }) => step.name)).toEqual(["Denot", "Services"]);
    const catalog = data.find((d) => d["@type"] === "OfferCatalog");
    expect(catalog.itemListElement.map((o: { itemOffered: { name: string } }) => o.itemOffered.name)).toEqual(OFFERS.map((o) => o.title));
    expect(catalog.itemListElement.map((o: { priceSpecification?: { minPrice: number } }) => o.priceSpecification?.minPrice)).toEqual([5000, undefined, 1750]);
    expect(catalog.itemListElement[0].priceSpecification.priceCurrency).toBe("GBP");
  });

  it("writes no em dash", async () => {
    await draw();
    expect(words()).not.toMatch(/[\u2014\u2015]/);
  });

describe("How it works's layout", () => {
  it("stacks each step's words under its name on every screen, so no long name pushes them aside", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/app/site-pages.css", "utf8");
    const start = css.indexOf(".sv-steps {");
    const block = css.slice(start, css.indexOf(".sv-why", start));
    expect(block).not.toContain("subgrid");
    expect(block).not.toContain("max-content");
    expect(block).not.toContain("@media");
    expect(block).toMatch(/\.sv-step \.sv-item-text \{[^}]*grid-column: 2;/);
  });
});

});
