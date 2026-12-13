/**
 * The library card that closes the About section: a slip listing her address
 * then her profiles, each beside a pencilled date, signed, in its pocket.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { PERSON, PROFILES } from "@/lib/site/person";
import { LibraryCard } from "./LibraryCard";

const WORDS = resolveCopy({}, HOME_SLOTS);

const card = (words = WORDS) => {
  const doc = new DOMParser().parseFromString(renderToStaticMarkup(<LibraryCard words={words} />), "text/html");
  return doc.querySelector(".pocket")!;
};

describe("LibraryCard", () => {
  it("lists her address first, then her profiles in their order, each in its own words", () => {
    const links = [...card().querySelectorAll<HTMLAnchorElement>(".slip-link")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([`mailto:${PERSON.email}`, ...PROFILES.map((p) => p.href)]);
    expect(links.map((a) => a.textContent)).toEqual([WORDS["footer.links.email"], ...PROFILES.map((p) => WORDS[`profile.social.${p.id}.label`])]);
  });

  it("opens a profile apart, marked as hers and named for social_clicked; the address is a plain link", () => {
    const [mail, ...profiles] = [...card().querySelectorAll<HTMLAnchorElement>(".slip-link")];
    expect(mail.hasAttribute("target")).toBe(false);
    expect(mail.hasAttribute("rel")).toBe(false);
    expect(mail.hasAttribute("data-social")).toBe(false);
    profiles.forEach((a, i) => {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("me noopener");
      expect(a.getAttribute("data-social")).toBe(PROFILES[i].id);
    });
  });

  it("pencils a date beside each row, unheard, each written in after the one above it", () => {
    const dates = [...card().querySelectorAll<HTMLElement>(".pencil-date")];
    expect(dates).toHaveLength(PROFILES.length + 1);
    expect(dates.map((d) => d.textContent)).toEqual(["26·06·24", "06·07·25", "14·01·26", "12·11·26", "30·11·26"].slice(0, dates.length));
    for (const date of dates) {
      expect(date.parentElement!.getAttribute("aria-hidden")).toBe("true");
      expect(date.textContent).toMatch(/^[\d·]+$/);
      // in pencil, written in by the pencil
      expect(date.className).toBe("handwritten pencil-caps pencil-date");
    }
    // at the tilt each row was written at, going down the slip
    expect(dates.map((d) => d.style.getPropertyValue("--tilt"))).toEqual(["0deg", "1.5deg", "-2deg", "0deg", "1.5deg"].slice(0, dates.length));
    expect(dates.map((d) => d.style.getPropertyValue("--hw-wait"))).toEqual(dates.map((_, i) => `${i * 200}ms`));
    // and no stamp on the slip but the bookplate on its pocket
    expect(card().querySelector(".slip .stamp")).toBeNull();
  });

  it("is headed, signed, labelled and bookplated in its slots' words", () => {
    const words = { ...WORDS, "about.card.title": "Post to", "about.card.label": "Shelf 9", "footer.sigil": "M.W.", "ex.bookplate.top": "Ex libris" };
    const pocket = card(words);
    expect(pocket.querySelector(".slip-head")!.textContent).toBe("Post to");
    expect(pocket.querySelector(".pocket-label")!.textContent).toBe("Shelf 9");
    expect(pocket.querySelector(".slip-signature")!.textContent).toContain("M.W.");
    expect(pocket.querySelector(".slip")!.getAttribute("data-track-location")).toBe("library-card");
    expect([...pocket.querySelectorAll(".pocket-front textPath")].map((t) => t.textContent)).toEqual(["Ex libris", WORDS["ex.bookplate.bottom"]]);
  });
});
