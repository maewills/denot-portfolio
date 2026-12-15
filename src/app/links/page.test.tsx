/**
 * The Links page as a Page row's body has it (src/lib/pages/page-words.ts):
 * each button's words on its own address, and the About row's roles.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { SiteCopy } from "@/lib/copy/slots";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { BIO_LINKS } from "@/lib/site/links";
import { withPageBodies } from "@/lib/pages/page-words";
import { ABOUT_PATH } from "@/lib/site/person";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) and the moving landscape are drawn and tested on their own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/links/BioScene", () => ({ BioScene: () => null }));
vi.mock("@/components/links/BioMotion", () => ({ BioMotion: () => null }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** The page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(bodies: Record<string, PageBody>, copy: SiteCopy = {}) {
  content.current = { notes: [], people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the Links page", () => {
  it("draws each button's words on its own address, whatever order the body tells them in", async () => {
    await draw({
      links: body(li("Say hello: Write any time"), li("A new button: with nowhere to go"), li("about ME: Read it all"), li("[Latest]")),
      about: body(p("Roles: Maker, Writer")),
    });
    const buttons = [...document.querySelectorAll(".bio-links a")];
    expect(buttons.map((a) => a.getAttribute("href"))).toEqual(BIO_LINKS.map((link) => link.href));
    const about = buttons.find((a) => a.getAttribute("href") === ABOUT_PATH)!;
    expect(about.querySelector(".bio-link-label")?.textContent).toBe("about ME");
    expect(about.querySelector(".bio-link-note")?.textContent).toBe("Read it all");
    expect(buttons.find((a) => a.getAttribute("href")?.startsWith("mailto:"))?.querySelector(".bio-link-note")?.textContent).toBe("Write any time");
    expect(document.body.textContent).not.toContain("A new button");
    // "[Latest]" marks the newest Field Note's place: never a button of its own
    expect(document.body.textContent).not.toContain("[Latest]");
    // the rest as the code has them
    expect(texts(".bio-link-label")).toEqual(BIO_LINKS.map((link) => (link.href === ABOUT_PATH ? "about ME" : link.label)));
    // each label's words underlined in pencil line by line, as the button lifts
    expect(texts(".bio-link-label > .bio-link-words")).toEqual(texts(".bio-link-label"));
    // and the roles under her name are the About row's
    expect(document.querySelector(".bio-roles")?.textContent).toBe("Maker · Writer");
  });

  it("opens the About page from the profile picture, named as the About me button is", async () => {
    await draw({ links: body(li("about ME: Read it all")) });
    const portrait = document.querySelector<HTMLAnchorElement>("a.bio-portrait-link")!;
    expect(portrait.getAttribute("href")).toBe(ABOUT_PATH);
    expect(portrait.getAttribute("aria-label")).toBe("about ME");
    // counted as a link-in-bio tap, ahead of the buttons
    expect(portrait.getAttribute("data-bio-position")).toBe("0");
    expect(portrait.getAttribute("data-bio-label")).toBe("Profile picture");
    // the picture alone is the link: the ring's words round it are its frame,
    // outside the link, so the link's name holds all the words it shows
    expect(portrait.querySelector(".bio-avatar")).not.toBeNull();
    expect(portrait.querySelector(".bio-ring")).toBeNull();
    expect(portrait.closest(".bio-portrait")?.querySelector(".bio-ring")).not.toBeNull();
    expect(portrait.closest(".bio-links")).toBeNull();
  });

  it("names the profile picture's link with the code's About me words when Notion has none", async () => {
    await draw({});
    expect(document.querySelector("a.bio-portrait-link")?.getAttribute("aria-label")).toBe(BIO_LINKS.find((link) => link.href === ABOUT_PATH)!.label);
  });
  it("pencils Home in by hand, as the footer is signed", async () => {
    await draw({}, { "links.ui.homeTop": "Home · Denot" });
    const home = document.querySelector<HTMLAnchorElement>("a[data-bio-home]")!;
    expect(home.getAttribute("href")).toBe("/");
    // the handwriting, not the secondary button's italic
    expect(home.classList.contains("btn-secondary")).toBe(false);
    const hand = home.querySelector<HTMLElement>(".handwritten.hand.bio-home-hand")!;
    expect(hand).not.toBeNull();
    // named once, by its words, for a screen reader
    expect(home.textContent).toBe("Home · Denot");
    expect(hand.querySelector(".sr-only")?.textContent).toBe("Home · Denot");
    // plainly there until it mounts and writes itself
    expect(hand.dataset.write).toBe("plain");
  });
});
