/**
 * The CV page as a Page row's body has it (src/lib/pages/page-words.ts): more
 * jobs than the code has, each with its own organisation, client and years.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import type { SiteCopy } from "@/lib/copy/slots";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { withPageBodies } from "@/lib/pages/page-words";
import { CV_WORK } from "@/lib/site/portfolio";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) is drawn and tested on its own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const h2 = (text: string) => block("heading_2", text);
const h3 = (text: string) => block("heading_3", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** `count` jobs, each with an organisation, its years and a line. */
const jobs = (count: number, client: Record<number, string> = {}) =>
  Array.from({ length: count }, (_, i) => [
    h3(`Job ${i + 1}`),
    p(`Organisation: Org ${i + 1}`),
    ...(client[i + 1] ? [p(`Client: ${client[i + 1]}`)] : []),
    p(`Dates: ${2000 + i} to ${2001 + i}`),
    li(`Line of job ${i + 1}.`),
  ]).flat();

/** The page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(bodies: Record<string, PageBody>, copy: SiteCopy = {}, notes: SiteContent["notes"] = []) {
  content.current = { notes, people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the CV page", () => {
  it("links her LinkedIn and her GitHub, each once: its mark and handle on screen, its address for paper", async () => {
    await draw({});
    const contact = document.querySelector(".pg-cv-contact")!;
    const links = [...contact.querySelectorAll<HTMLAnchorElement>("a[data-social]")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://www.linkedin.com/in/maewills/", "https://github.com/maewills"]);
    expect(links.map((a) => a.dataset.social)).toEqual(["linkedin", "github"]);
    expect(texts(".pg-cv-handle", contact)).toEqual([DEFAULT_COPY["profile.social.linkedin.handle"], DEFAULT_COPY["profile.social.github.handle"]]);
    expect(texts(".pg-cv-address", contact)).toEqual(["linkedin.com/in/maewills", "github.com/maewills"]);
    expect(links.map((a) => a.querySelector("svg")?.getAttribute("data-icon"))).toEqual(["linkedin", "github"]);
    // named for a screen reader by the place and the whole address, the handle shown within it
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual(["LinkedIn: linkedin.com/in/maewills", "GitHub: github.com/maewills"]);
    for (const a of links) expect(a.getAttribute("rel")).toBe("me noopener");
  });

  it("names each profile with her words for it in Notion", async () => {
    await draw({}, { "profile.social.linkedin.label": "LinkedIn profile", "profile.social.linkedin.handle": "Megan on LinkedIn" });
    const linkedin = document.querySelector<HTMLAnchorElement>('.pg-cv-contact a[data-social="linkedin"]')!;
    expect(linkedin.querySelector(".pg-cv-handle")?.textContent).toBe("Megan on LinkedIn");
    expect(linkedin.getAttribute("aria-label")).toBe("LinkedIn profile: linkedin.com/in/maewills");
  });

  it("draws more jobs than the code has, each with its own organisation, client and years", async () => {
    await draw({ cv: body(h2("Experience"), ...jobs(6, { 2: "A client" }), h3("Earlier"), p("Before all that.")) });
    const items = [...document.querySelectorAll(".pg-cv-jobs > li")];
    expect(items.map((item) => item.querySelector("h3")?.textContent)).toEqual(["Job 1, Org 1", "Job 2, Org 2", "Job 3, Org 3", "Job 4, Org 4", "Job 5, Org 5", "Job 6, Org 6"]);
    expect(texts(".pg-cv-dates")).toEqual(["2000 to 2001", "Client: A client · 2001 to 2002", "2002 to 2003", "2003 to 2004", "2004 to 2005", "2005 to 2006"]);
    // each pencilled in, written as its job rises into place, and read whole
    for (const dates of document.querySelectorAll(".pg-cv-dates")) {
      const pencil = dates.querySelector<HTMLElement>(":scope > .handwritten.pencil-caps")!;
      expect(pencil.style.getPropertyValue("--hw-wait")).toBe("350ms");
      expect(pencil.querySelector(".sr-only")!.textContent).toBe(dates.textContent);
    }
    expect(texts(".pg-body", items[5])).toEqual(["Line of job 6."]);
    expect(document.body.textContent).toContain("Before all that.");
    // the code's client for its third job never moves onto the body's third
    expect(document.querySelector(".pg-cv-jobs")?.textContent).not.toContain(DEFAULT_COPY["cv.job.3.client"]);
  });

  it("draws the break before her early work, then that work with its place and no dates", async () => {
    await draw({
      cv: body(
        h2("Experience"),
        ...jobs(2),
        h3("Early work in the Bay Area"),
        p("Before London, California."),
        p("And the arts."),
        h3("Specialist"),
        p("Organisation: Theatre"),
        p("Dates: 2008 to 2011"),
        p("Place: San Jose, CA"),
        p("Ran the database."),
        h3("Director"),
        p("Organisation: Dance Co"),
      ),
    });
    expect(document.querySelectorAll(".pg-cv-jobs > li")).toHaveLength(2);
    const group = document.querySelector(".pg-cv-break")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.querySelector("h3")!.textContent).toBe("Early work in the Bay Area");
    expect(texts(".pg-body", group as HTMLElement)).toEqual(["Before London, California.", "And the arts."]);
    const early = [...document.querySelectorAll(".pg-cv-early > li")];
    expect(early.map((item) => item.querySelector("h4")?.textContent)).toEqual(["Specialist, Theatre", "Director, Dance Co"]);
    expect(texts(".pg-cv-place")).toEqual(["San Jose, CA"]);
    expect(document.querySelector(".pg-cv-early")!.textContent).not.toMatch(/2008|2011/);
    expect(texts(".pg-body", early[0] as HTMLElement)).toEqual(["Ran the database."]);
  });

  it("lists her writing under Education, each recent note linked to the Field Note of its title", async () => {
    const live = { id: "n1", slug: "designing-for-attention-and-curiosity-online", title: "Designing for Attention and Curiosity Online", description: "", date: "2026-10-10", created: "2026-10-10T00:00:00.000Z", lastEdited: "2026-10-10T00:00:00.000Z", tags: [], featured: false, font: "default" as const, fullWidth: false };
    await draw({}, {}, [live]);
    const section = document.querySelector('section[aria-labelledby="cv-writing"]')!;
    expect(section.querySelector("h2")!.textContent).toBe("Writing and ideas");
    expect(section.previousElementSibling?.getAttribute("aria-labelledby")).toBe("cv-education");
    // drawn as What I do is: a run of titles, named for a screen reader by her label
    expect(texts("#cv-notes.sr-only", section)).toEqual(["Recent field notes"]);
    const items = [...section.querySelectorAll(".pg-cv-notes li")];
    expect(items).toHaveLength(4);
    expect(section.querySelector(".pg-cv-notes")!.getAttribute("aria-labelledby")).toBe("cv-notes");
    // the one note Notion has is linked; the others, not yet found, are their titles alone
    const links = [...section.querySelectorAll<HTMLAnchorElement>(".pg-cv-notes a")];
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([["Designing for Attention and Curiosity Online", "/field-notes/designing-for-attention-and-curiosity-online"]]);
    // then what she writes and is open to, as one paragraph under them
    expect(texts(".pg-body", section)).toEqual([`${DEFAULT_COPY["cv.writing.intro"]} ${DEFAULT_COPY["cv.writing.open"]}`]);
    expect(section.querySelector(".pg-cv-notes")!.compareDocumentPosition(section.querySelector(".pg-body")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("leaves Writing and ideas off when every line of it is blank", async () => {
    await draw({}, { "cv.writing.intro": "", "cv.writing.open": "", "cv.writing.note.1": "", "cv.writing.note.2": "", "cv.writing.note.3": "", "cv.writing.note.4": "" });
    expect(document.querySelector('section[aria-labelledby="cv-writing"]')).toBeNull();
  });

  it("draws a qualification with no school as its award alone", async () => {
    await draw({ cv: body(h2("Education"), h3("A certificate"), h3("A degree"), p("School: A college")) });
    const items = [...document.querySelectorAll(".pg-cv-education li")];
    expect(items.map((li) => li.textContent)).toEqual(["A certificate", "A degreeA college"]);
    expect(items[0].querySelector("span")).toBeNull();
  });

  it("pencils a job's place after its years", async () => {
    await draw({ cv: body(h2("Experience"), h3("Designer"), p("Organisation: Acme"), p("Client: Google"), p("Dates: Jun 2021 to Feb 2026"), p("Place: London"), h3("Founder"), p("Dates: 2026 to present")) });
    expect(texts(".pg-cv-dates")).toEqual(["Client: Google · Jun 2021 to Feb 2026 · London", "2026 to present"]);
  });

  it("draws fewer jobs than the code has; one left without a field keeps that place's, one past the code's goes without", async () => {
    await draw({ cv: body(h2("Experience"), h3("Only job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3")).toEqual([`Only job, ${DEFAULT_COPY["cv.job.1.organisation"]}`]);
    expect(texts(".pg-cv-dates")).toEqual([`2020 to ${DEFAULT_COPY["cv.job.1.to"]}`]);
    await draw({ cv: body(h2("Experience"), ...jobs(5), h3("Sixth job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3").at(-1)).toBe("Sixth job");
    expect(texts(".pg-cv-dates").at(-1)).toBe("2020");
  });

  it("draws the body's words in each part, under the CV's own headings, each piece of work on its own link", async () => {
    await draw(
      {
        cv: body(
          h2("profile"),
          p("First, introducing her."),
          p("The lede."),
          p("More."),
          h2("What I do"),
          li("Chip"),
          p("Range."),
          h2("Selected work"),
          h3("Sea-Buddies"),
          p("New summary."),
          h3("google retail training"),
          h2("Skills"),
          li("Area: Detail"),
          h2("Education"),
          h3("An award"),
          p("School: A school"),
          h2("Write to me"),
          p("Closing words."),
        ),
      },
      { "cv.ui.heading.what": "Services" },
    );
    expect(document.querySelector(".pg-lede")?.textContent).toBe("The lede.");
    expect(texts("#cv-profile ~ div .pg-body")).toEqual(["More."]);
    expect(document.querySelector("#cv-what")?.textContent).toBe("Services");
    expect(texts(".pg-chips li")).toEqual(["Chip"]);
    expect(texts("#cv-what ~ div > .pg-body")).toEqual(["Range."]);
    const sea = [...document.querySelectorAll(".pg-cv-work li")].find((item) => item.querySelector("h3")?.textContent === "Sea-Buddies")!;
    expect(sea.querySelector("a")?.getAttribute("href")).toBe("/work/sea-buddies");
    expect(sea.querySelector(".pg-body")?.textContent).toBe("New summary.");
    expect(texts(".pg-cv-work h3")).toHaveLength(CV_WORK.length);
    expect(texts(".pg-cv-skills dt")).toEqual(["Area"]);
    expect(texts(".pg-cv-skills dd")).toEqual(["Detail"]);
    expect(texts(".pg-cv-education li")).toEqual(["An awardA school"]);
    expect(document.querySelector("#cv-closing")?.textContent).toBe("Write to me");
    expect(texts(".pg-cv-closing .pg-body")).toEqual(["Closing words."]);
  });

  it("sets her quote over the Profile, in the Profile's column, with where it is from", async () => {
    await draw({});
    const row = document.querySelector(".pg-cv-quote")!;
    // straight after the header, before the Profile
    expect(row.previousElementSibling?.tagName).toBe("HEADER");
    expect(row.nextElementSibling?.getAttribute("aria-labelledby")).toBe("cv-profile");
    const figure = row.querySelector("figure")!;
    expect(figure.getAttribute("aria-label")).toBe("Quote");
    expect(figure.querySelector("blockquote p")?.textContent).toBe("Answers are easy. It\u2019s asking the right questions which is hard.");
    expect(figure.querySelector("figcaption")?.textContent).toBe("Doctor Who, The Face of Evil, 1977");
  });

  it("says the quote her Notion gives, from a Site Copy row or the CV's Quote part", async () => {
    await draw({}, { "cv.quote.text": "Bow ties are cool.", "cv.quote.cite": "The Doctor" });
    expect(texts(".pg-cv-quote p")).toEqual(["Bow ties are cool."]);
    expect(texts(".pg-cv-quote figcaption")).toEqual(["The Doctor"]);
    await draw({ cv: body(h2("Quote"), p("Fantastic."), p("Source: Series 1")) });
    expect(texts(".pg-cv-quote p")).toEqual(["Fantastic."]);
    expect(texts(".pg-cv-quote figcaption")).toEqual(["Series 1"]);
  });

  it("goes without its source when that row is blanked, and without the quote when its words are", async () => {
    await draw({}, { "cv.quote.cite": "" });
    expect(document.querySelector(".pg-cv-quote p")).not.toBeNull();
    expect(document.querySelector(".pg-cv-quote figcaption")).toBeNull();
    await draw({}, { "cv.quote.text": "" });
    expect(document.querySelector(".pg-cv-quote")).toBeNull();
    expect(document.querySelector("#cv-profile")).not.toBeNull();
  });

  it("shows a single opening paragraph", async () => {
    await draw({ cv: body(p("Only one paragraph.")) });
    expect(document.querySelector(".pg-lede")?.textContent).toBe("Only one paragraph.");
  });
});
